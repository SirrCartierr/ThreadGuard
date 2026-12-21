"""Extract inert text only. Never render, send, or follow links in corpus mail."""
import hashlib
import json
import re
import sys
import tarfile
from email import policy
from email.parser import BytesParser
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
DATA = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'data'
DATA.mkdir(parents=True, exist_ok=True)
URL = 'https://spamassassin.apache.org/old/publiccorpus/'


class VisibleText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.skip = False
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style', 'head'):
            self.skip = True

    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'head'):
            self.skip = False

    def handle_data(self, text):
        if not self.skip:
            self.parts.append(text)


def clean(text):
    return ' '.join(text.split())


def preview(raw):
    message = BytesParser(policy=policy.default).parsebytes(raw)
    subject = clean(str(message.get('subject', '')))[:240]
    part = message.get_body(preferencelist=('plain', 'html'))
    body = ''
    if part:
        payload = part.get_payload(decode=True) or b''
        try:
            body = payload.decode(part.get_content_charset() or 'utf8', errors='replace')
        except (LookupError, UnicodeError):
            body = payload.decode('utf8', errors='replace')
        if part.get_content_type() == 'text/html':
            parser = VisibleText()
            parser.feed(body)
            body = ' '.join(parser.parts)
    return subject, clean(body)[:400]


def digest(text):
    return hashlib.sha256(text.encode()).hexdigest()


def normalise(text):
    return re.sub(r'[\W_]+', ' ', re.sub(r'\d+', '0', text.casefold())).strip()


def prepare():
    seen = {}
    excluded = set()
    total = 0
    for line in (ROOT / 'archives.sha256').read_text().splitlines():
        checksum, filename = line.split()
        path = DATA / filename
        if not path.exists():
            with urlopen(URL + filename, timeout=60) as response:
                path.write_bytes(response.read())
        if hashlib.sha256(path.read_bytes()).hexdigest() != checksum:
            raise ValueError(f'Archive checksum failed for {filename}')
        label = int('_spam' in filename)
        with tarfile.open(path, 'r:bz2') as archive:
            for entry in archive:
                if not entry.isfile() or not re.fullmatch(r'\d+\.[a-f0-9]{32}', Path(entry.name).name):
                    continue
                total += 1
                subject, snippet = preview(archive.extractfile(entry).read())
                text = clean(subject + ' ' + snippet)
                key = digest(normalise(text))
                if key in seen:
                    if seen[key]['label'] != label:
                        excluded.add(key)
                    continue
                if not subject or not normalise(text):
                    continue
                # Keep replies, forwards and numbered variations together.
                group = normalise(re.sub(r'^(?:(?:re|fw|fwd)\s*:\s*)+', '', subject, flags=re.I))
                bucket = int(digest(group)[:8], 16) % 100
                split = 'train' if bucket < 70 else 'validation' if bucket < 85 else 'test'
                seen[key] = dict(text=text, label=label, split=split)
    records = [row for key, row in seen.items() if key not in excluded]
    (DATA / 'rows.jsonl').write_text(''.join(json.dumps(row) + '\n' for row in records))
    print(f'{len(records)} usable previews from {total} records ({len(excluded)} conflicting groups excluded)')


if __name__ == '__main__':
    prepare()

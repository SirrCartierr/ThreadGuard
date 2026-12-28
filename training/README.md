# Spam detector evaluation

The detector uses subject and preview text. It runs on the device and never needs the training archives at runtime. The detector and the six-way personal category model answer separate questions. An email can be unwanted without resembling historical spam.

## Data and evaluation

The [Apache SpamAssassin public corpus](https://spamassassin.apache.org/old/publiccorpus/) contains historical mailing-list conversations, newsletters and spam. See [the corpus notes](https://spamassassin.apache.org/old/publiccorpus/readme.html) for provenance, copyright and handling instructions. Keep messages offline. Never deliver them to an inbox or open their links. The project distributes numeric weights, checksums and preparation code. It does not redistribute the archived messages.

1. Python reads the five checksum-pinned archives in memory. It extracts a subject of up to 240 characters and a plain-text or stripped HTML preview of up to 400. No attachments or external resources are opened.
2. We found 6,046 records. Skipping missing subjects, empty previews with no usable text, and duplicate normalised text left 5,794 examples. Conflicting duplicate labels are excluded. The split groups normalised subjects, removing reply and forwarding prefixes and replacing digit runs. Different subjects with similar content can still overlap.
3. Of these, 4,168 were used for training, 856 for validation and 770 for testing. Each training preview also contributes an 80-character variant. The training batch adds three copies of each of the 90 hand-written English and Malay seeds to give modern short messages more weight. The demo inbox is outside the corpus.
4. A logistic regression model uses 32,768 hashed word and character trigram features. Training uses deterministic shuffling and 36 passes. We quantise coefficients to 8 bits before evaluating. The runtime uses the same feature extractor.
5. The detector abstains on fewer than four tokens. For 4–15 tokens it requires at least 0.995. Longer messages use the selected threshold of 0.82. The trainer maximises validation F1 among cutoffs at or above 0.80 with at most 1% false positives on validation. Scores are internal decision values, not calibrated probabilities.

## Observed results

| On the same 770 historical previews | Spam flagged | Spam missed | Legitimate flagged | Legitimate unflagged |
|---|---:|---:|---:|---:|
| 0.1.0 default spam category | 92 | 167 | 85 | 426 |
| 0.2.0 spam alert | 215 | 44 | 3 | 508 |

The 0.2.0 alert reached 98.62% precision, 83.01% recall, 90.15% F1 and a 0.59% false-positive rate. The baseline used the default category from commit `222fc81` without review history. We checked earlier model variants on this same test split while developing the detector. Treat these as development results. An independent modern evaluation is still needed.

The benchmark scores only the binary alert. It does not measure the review queue, personalised categories, Malay accuracy, or phishing detection. Very short messages and novel spam patterns can be missed. A missing alert never verifies a sender or link.

## Reproduce

Use Python 3.12 and Node.js 24 from the repository root. Both scripts use standard libraries. Preparing the data requires internet access to the Apache archive.

```sh
python3 training/prepare.py
node training/verify.js
node training/train.js
node training/verify.js
node --test tests/*.test.js
```

The preparation script caches archives and previews in the ignored `training/data/` folder. Delete that folder after evaluation if you do not need the data. The training script overwrites `src/weights.js` and `training/metrics.json`. The verification script runs the packaged runtime on the test rows and compares all four counts with the committed results.

## Personal matches

Run `node training/personal-eval.js` with Node 24 to compare personal matching on and off with identical feedback. Each synthetic case supplies two unwanted examples and three unseen previews from different senders. One preview uses related wording, one covers a different topic and one has a receipt or security subject. The examples are hand-written in English and Malay for regression testing. They do not provide a representative accuracy estimate.

The personal classifier uses a set of distinct words for each reviewed conversation. Words must contain at least three letters. It builds an inverted index per workspace and weights each word by `1 + ln((10 + N)/(10 + document frequency))`. The smoothing reduces the effect of rare words with very little feedback. A neighbour needs four shared words. Two unwanted neighbours with cosine similarity at least 0.55 are required, and a kept neighbour at or above 0.45 vetoes the match. The thresholds are engineering choices. Reused boilerplate can cause false matches, and short or reworded messages can escape matching.

Only the match count and an explanation are added to the review annotations. The temporary index is discarded after analysis. The historical logistic regression weights and their benchmark are unchanged.

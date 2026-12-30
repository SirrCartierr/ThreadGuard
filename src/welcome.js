import { icon, spider, webArt } from './icons.js';

document.querySelector('#logo').innerHTML = spider(36);
document.querySelector('#art').innerHTML = webArt();
document.querySelector('#try').insertAdjacentHTML('beforeend',icon('arrow',17));
for (const node of document.querySelectorAll('[data-icon]')) {
  node.innerHTML = icon(node.dataset.icon,20);
}
document.querySelector('#guide-link').addEventListener('click', () => {
  document.querySelector('#local-info').open = true;
  document.querySelector('#gmail').focus();
});

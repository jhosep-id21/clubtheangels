const viewer = document.querySelector('dialog')
for (const photo of document.querySelectorAll('.gallery button')) {
  photo.addEventListener('click', () => {
    viewer.querySelector('img').src = photo.querySelector('img').src
    viewer.querySelector('h3').textContent = photo.textContent
    viewer.showModal()
  })
}
function markSection() {
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === (location.hash || '#inicio')) link.setAttribute('aria-current','location')
    else link.removeAttribute('aria-current')
  }
}
window.addEventListener('hashchange',markSection)
markSection()

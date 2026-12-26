/* Pose data-theme sur <html> AVANT le premier rendu (anti-flash clair/sombre).
   Source : choix explicite (localStorage 'doumaflow-theme') sinon préférence système.
   Le bouton de bascule et la persistance sont gérés par site.js. */
(function () {
  var t = null;
  try {
    t = localStorage.getItem('doumaflow-theme');
  } catch (error) {
    console.warn('Impossible de lire la préférence de thème du navigateur.', error);
  }
  if (t !== 'light' && t !== 'dark') {
    t = (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }
  document.documentElement.setAttribute('data-theme', t);
})();

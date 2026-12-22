/* AVANTY_THEME_BOOTSTRAP_V1 — resolve the saved palette before any stylesheet paints. */
(function () {
  'use strict';
  var root = document.documentElement;
  var theme = 'dark';
  try {
    theme = window.localStorage.getItem('avanty-visual-theme') === 'light' ? 'light' : 'dark';
  } catch (error) {
    theme = 'dark';
  }
  root.setAttribute('data-av-theme', theme);
})();

"use strict";
// Test en cours : dernier serveur utilisé, pages ouvertes et contrôles faits
module.exports = {
  server: null,
  pages: [],
  checks: [],
  allowed: [],
  reset() {
    this.server = null;
    this.pages = [];
    this.checks = [];
    this.allowed = [];
  }
};

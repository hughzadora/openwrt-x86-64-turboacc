module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      from: { path: "^scripts/" },
      to: { circular: true },
    },
    {
      name: "scripts-use-bun-runtime",
      severity: "error",
      from: { path: "^scripts/" },
      to: { path: "^node_modules/(?!@rill/standard|@commitlint)" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: "node_modules|build|patches",
  },
};

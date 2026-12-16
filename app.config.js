// Reads app.json and adds the Firebase file for Android push only when it exists.
const fs = require("fs");
const base = require("./app.json");

module.exports = () => {
  const expo = { ...base.expo };
  if (fs.existsSync("./google-services.json")) {
    expo.android = { ...expo.android, googleServicesFile: "./google-services.json" };
  }
  return expo;
};

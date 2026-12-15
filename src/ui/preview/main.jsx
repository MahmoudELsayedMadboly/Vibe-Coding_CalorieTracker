// Dev-only gallery of the shared components (npm run dev, then open
// /ui-preview.html). Not part of the production build or the app's views.
import React from "react";
import ReactDOM from "react-dom/client";
import { initI18n } from "../../i18n";
import Preview from "./Preview";

initI18n().then(() => {
  ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <Preview />
    </React.StrictMode>
  );
});

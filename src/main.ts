import "@fontsource-variable/geist";
import "./app.css";
import { mount } from "svelte";
import { registerSW } from "virtual:pwa-register";
import App from "./App.svelte";

mount(App, { target: document.getElementById("app")! });

// The service worker caches the app files so it opens offline. It talks only to this origin.
registerSW({ immediate: true });

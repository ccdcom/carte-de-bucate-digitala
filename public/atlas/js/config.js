/* ==========================================================================
   Europe on a Plate — CONFIGURATION
   Created by Christian Coandă
   ========================================================================== */

window.ATLAS_CONFIG = {
  owner: "Christian Coandă",

  /* ---- Amazon page for "Europe on a Plate": every dish photo and "Get the Book" open this link ---- */
  amazonUrl: "https://www.amazon.com/Europe-Plate-Countries-Culture-Collection/dp/B0HJ97HVNC?th=1",

  /* Visitor counter shows real visitors + this starting number */
  visitorsStart: 500,

  links: {
    logo: "https://carte-de-bucate-digitala.vercel.app",
    europeOnAPlate: "https://carte-de-bucate-digitala.vercel.app/carte"
  },

  globe: {
    texture: (window.ATLAS_TEXTURES || {}).earth || "assets/img/earth-blue-marble.jpg",
    bump: (window.ATLAS_TEXTURES || {}).bump || "assets/img/earth-topology.png",
    stars: (window.ATLAS_TEXTURES || {}).stars || "assets/img/night-sky.png",
    atmosphereColor: "#7fb2ff",
    atmosphereAltitude: 0.2,
    autoRotateSpeed: 0.6,
    idleSeconds: 6,
    startView: { lat: 40, lng: 12, altitude: 2.35 }
  }
};

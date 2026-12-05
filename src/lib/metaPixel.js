const PIXEL_ID = "2087662671930584";

export function trackMetaEvent(eventName, params = {}, options = {}) {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;

  if (options.eventID) {
    const key = `purebreed_meta_${eventName}_${options.eventID}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch (e) {
      // Continue tracking if browser storage is unavailable.
    }
  }

  const eventOptions = options.eventID ? { eventID: options.eventID } : {};

  if (options.custom) {
    window.fbq("trackCustom", eventName, params, eventOptions);
  } else {
    window.fbq("track", eventName, params, eventOptions);
  }
}

export { PIXEL_ID };

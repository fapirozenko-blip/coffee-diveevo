"use strict";

const siteSecurity = (() => {
  const googleImages = /^(?:lh[3-6]\.googleusercontent\.com|drive\.google\.com)$/;
  const localPhoto = /^\.\/images\/[\w-][\w.-]*\.(?:webp|avif|png|jpe?g|gif|svg)$/i;
  const yandexHost = /^(?:www\.)?yandex\.(?:ru|com)$/;
  const mapParams = {
    yandex: "ll z mode rtext rtt whatshere[point] whatshere[zoom] text poi[point] poi[uri]",
    yandexFrame: "ll pt z l text mode oid orgId",
    gis: "m to from routeType",
    google: "api destination destination_place_id origin origin_place_id travelmode dir_action waypoints waypoint_place_ids avoid query query_place_id map_action center zoom basemap layer viewpoint heading pitch fov pano q daddr saddr ll z cid data"
  };

  function httpsUrl(value) {
    const text = String(value ?? "").trim();
    if (!/^https:\/\//i.test(text) || /[\\\u0000-\u001f\u007f]/.test(text)) return null;
    try {
      const url = new URL(text);
      return !url.username && !url.password && !url.port ? url : null;
    } catch {
      return null;
    }
  }

  function image(value, localDirectory = "./") {
    const text = String(value ?? "").trim();
    if (localPhoto.test(text)) return new URL(localDirectory + text.slice(2), document.baseURI);
    const url = httpsUrl(text);
    if (!url) return null;
    if (url.hostname === "fapirozenko-blip.github.io") {
      const relative = url.pathname.replace(/^\/coffee-diveevo\/(?:preview\/)?/, "./");
      if (localPhoto.test(relative)) return new URL(localDirectory + relative.slice(2), document.baseURI);
    }
    if (googleImages.test(url.hostname) && (url.hostname !== "drive.google.com" || url.pathname === "/thumbnail")) return url;
    return null;
  }

  function social(kind, value) {
    const url = httpsUrl(value);
    if (!url) return null;
    const host = url.hostname;
    const path = url.pathname;
    const direct = {
      telegram: /^(?:www\.)?(?:t\.me|telegram\.me)$/.test(host) && /^\/(?:s\/|joinchat\/|\+)?[\w-]+(?:\/\d+)?\/?$/.test(path),
      vk: /^(?:www\.|m\.)?vk\.(?:com|ru)$/.test(host) && /^\/[\w.-]+\/?$/.test(path) && !/^(?:\/away\/?$)|\.(?:php|aspx|html?)\/?$/i.test(path),
      instagram: /^(?:www\.)?instagram\.com$/.test(host) && /^\/(?:(?:p|reel)\/)?[\w.-]+\/?$/.test(path),
      max: /^(?:www\.)?max\.ru$/.test(host) && /^\/(?:(?:u\/)?[\w-]+\/?)?$/.test(path)
    };
    if (direct[kind] !== true) return null;
    url.search = url.hash = "";
    return url;
  }

  function map(kind, value) {
    const url = httpsUrl(value);
    if (!url || /%(?:2f|5c|25)|\/\//i.test(url.pathname)) return null;
    const host = url.hostname;
    const path = url.pathname;
    const direct = {
      yandex: yandexHost.test(host) && /^\/maps(?:\/\d+\/[\w-]+)?(?:\/(?:search|routes|org)(?:\/[^/]+){0,2})?\/?$/i.test(path),
      yandexFrame: yandexHost.test(host) && /^\/map-widget\/v1\/?$/.test(path),
      gis: /^(?:www\.)?2gis\.ru$/.test(host) && /^\/(?:[\w-]+\/)?(?:directions|routeSearch|firm|geo|search)(?:\/[^/]+)*\/?$/i.test(path),
      google: (/^(?:www\.)?google\.com$/.test(host) && /^\/maps(?:\/(?:dir|search|place|@[^/]*)(?:\/[^/]+)*)?\/?$/.test(path))
        || (host === "maps.google.com" && path === "/" && (url.searchParams.has("q") || url.searchParams.has("daddr")))
    };
    if (direct[kind] !== true) return null;
    const allowed = mapParams[kind].split(" ");
    for (const [name, data] of [...url.searchParams]) {
      if (!allowed.includes(name)) url.searchParams.delete(name);
      else if (/^\s*(?:[a-z][a-z\d+.-]*:\s*\/\/|\/\/|(?:javascript|data|file):)|[\\\u0000-\u001f\u007f]/i.test(data)) return null;
    }
    url.hash = "";
    return url;
  }

  function contact(value) {
    return ["telegram", "vk", "instagram", "max"].map((kind) => social(kind, value)).find(Boolean)
      || ["yandex", "gis", "google"].map((kind) => map(kind, value)).find(Boolean)
      || null;
  }

  return { image, social, map, contact };
})();

const siteFonts = document.getElementById("site-fonts");
if (siteFonts) {
  const enableFonts = () => { siteFonts.media = "all"; };
  if (siteFonts.sheet) enableFonts();
  else siteFonts.addEventListener("load", enableFonts, { once: true });
}

if (document.documentElement.hasAttribute("data-preview")) {
  document.documentElement.setAttribute("data-startup", "");
  window.addEventListener("error", (event) => {
    if (event.target !== document.getElementById("site-script")) return;
    document.documentElement.removeAttribute("data-startup");
    const showError = () => { document.getElementById("menu-error").hidden = false; };
    if (document.getElementById("menu-error")) showError();
    else document.addEventListener("DOMContentLoaded", showError, { once: true });
  }, true);
}

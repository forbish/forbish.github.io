const files = new Set([
  "/", "/index.html", "/gallery.css", "/projects.json",
  "/icons/dynamic-backgrounds.svg", "/icons/github.svg",
  "/canyon-flow/index.html", "/canyon-flow/canyon-flow.css", "/canyon-flow/canyon-flow.js",
]);

export default {
  fetch(request) {
    const url = new URL(request.url);
    if (url.host !== "portfolio.forb.sh" || !files.has(url.pathname)) {
      return new Response("Not found", { status: 404 });
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    if (url.protocol !== "https:") {
      url.protocol = "https:";
      return Response.redirect(url, 308);
    }

    // Keep visitor cookies and credentials off the shared Pages origin.
    url.hostname = "forbish.github.io";
    return fetch(url.href, { method: request.method, redirect: "manual" });
  },
};

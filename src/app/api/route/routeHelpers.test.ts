import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildFallbackRoute,
  parseCoordinateParam,
  parseOsrmRoutePayload,
  parseTravelMode,
} from "./routeHelpers";

describe("routeHelpers", () => {
  it("parses valid coordinates and rejects invalid ranges", () => {
    assert.deepEqual(parseCoordinateParam("-7.0505,110.393"), {
      lat: -7.0505,
      lng: 110.393,
    });
    assert.equal(parseCoordinateParam("95,110"), null);
    assert.equal(parseCoordinateParam("-7,200"), null);
    assert.equal(parseCoordinateParam("abc,110"), null);
    assert.equal(parseCoordinateParam(null), null);
  });

  it("parses travel mode with foot as default", () => {
    assert.equal(parseTravelMode("motor"), "motor");
    assert.equal(parseTravelMode("foot"), "foot");
    assert.equal(parseTravelMode("other"), "foot");
    assert.equal(parseTravelMode(null), "foot");
  });

  it("builds realistic fallback route with isFallback true", () => {
    const origin = { lat: -7.0505, lng: 110.393 };
    const destination = { lat: -7.055, lng: 110.397 };
    const footRoute = buildFallbackRoute(origin, destination, "foot");
    const motorRoute = buildFallbackRoute(origin, destination, "motor");

    assert.equal(footRoute.isFallback, true);
    assert.deepEqual(footRoute.positions, [origin, destination]);
    assert.ok(footRoute.distanceMeters > 400);
    assert.ok(footRoute.durationSeconds > motorRoute.durationSeconds);
  });

  it("parses OSRM GeoJSON route payload", () => {
    const parsed = parseOsrmRoutePayload({
      code: "Ok",
      routes: [
        {
          distance: 720.5,
          duration: 540.2,
          geometry: {
            coordinates: [
              [110.393, -7.0505],
              [110.395, -7.052],
            ],
          },
        },
      ],
    });

    assert.equal(parsed.isFallback, false);
    assert.equal(parsed.distanceMeters, 720.5);
    assert.equal(parsed.durationSeconds, 540.2);
    assert.deepEqual(parsed.positions, [
      { lat: -7.0505, lng: 110.393 },
      { lat: -7.052, lng: 110.395 },
    ]);
  });

  it("throws on malformed OSRM response", () => {
    assert.throws(() => parseOsrmRoutePayload({ code: "NoRoute", routes: [] }));
  });
});

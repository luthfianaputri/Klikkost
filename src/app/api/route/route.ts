import { NextResponse } from "next/server";
import type { MapCoordinate } from "@/types/map";
import {
  buildFallbackRoute,
  distanceBetweenMeters,
  parseCoordinateParam,
  parseOsrmRoutePayload,
  parseTravelMode,
  type RoadRoute,
  type TravelMode,
} from "./routeHelpers";

const ROUTE_TIMEOUT_MS = 5_000;
const USER_AGENT = "KlikKost/1.0 (https://github.com/r00nm4/Klikkost)";

function getRoutingEndpoints(mode: TravelMode): string[] {
  const customRaw =
    mode === "foot"
      ? process.env.ROUTING_FOOT_URL || process.env.NEXT_PUBLIC_ROUTING_FOOT_URL
      : process.env.ROUTING_MOTOR_URL || process.env.NEXT_PUBLIC_ROUTING_MOTOR_URL;

  const customEndpoints = (customRaw ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const publicFallbacks =
    mode === "foot"
      ? [
          "https://routing.openstreetmap.de/routed-foot/route/v1/foot",
          "https://router.project-osrm.org/route/v1/foot",
        ]
      : [
          "https://routing.openstreetmap.de/routed-car/route/v1/driving",
          "https://router.project-osrm.org/route/v1/driving",
        ];

  return [...new Set([...customEndpoints, ...publicFallbacks])];
}

async function fetchFromOsrmEndpoint(
  baseUrl: string,
  origin: MapCoordinate,
  destination: MapCoordinate
): Promise<RoadRoute> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ROUTE_TIMEOUT_MS);

  try {
    const coordinates = `${origin.lng},${origin.lat};${destination.lng},${destination.lat}`;
    const url = new URL(`${baseUrl.replace(/\/+$/, "")}/${coordinates}`);
    url.searchParams.set("overview", "full");
    url.searchParams.set("geometries", "geojson");
    url.searchParams.set("steps", "false");

    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": USER_AGENT,
      },
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return parseOsrmRoutePayload(await response.json());
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = parseCoordinateParam(searchParams.get("origin"));
  const destination = parseCoordinateParam(searchParams.get("destination"));

  if (!origin || !destination) {
    return NextResponse.json(
      { message: "Parameter origin dan destination tidak valid." },
      { status: 400 }
    );
  }

  const mode = parseTravelMode(searchParams.get("mode"));

  if (distanceBetweenMeters(origin, destination) < 5) {
    return NextResponse.json({
      route: {
        positions: [origin, destination],
        distanceMeters: 0,
        durationSeconds: 0,
        isFallback: false,
      },
    });
  }

  const endpoints = getRoutingEndpoints(mode);
  for (const endpoint of endpoints) {
    try {
      const route = await fetchFromOsrmEndpoint(endpoint, origin, destination);
      return NextResponse.json(
        { route },
        {
          headers: {
            "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
          },
        }
      );
    } catch (error) {
      console.warn(
        `[Route] Endpoint ${endpoint} gagal:`,
        error instanceof Error ? error.message : error
      );
    }
  }

  return NextResponse.json(
    { route: buildFallbackRoute(origin, destination, mode) },
    { headers: { "Cache-Control": "no-store" } }
  );
}

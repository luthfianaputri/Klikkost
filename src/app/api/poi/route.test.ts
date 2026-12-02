import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mapGeoapifyFeatures, type MappedPoi } from "./geoapifyMapper";
import {
  buildOverpassQuery,
  deduplicatePois,
  getPoiName,
  mapOverpassElements,
} from "./poiHelpers";

const resolvePoiName = (tags: Record<string, unknown>) => ({
  name: typeof tags.name === "string" ? tags.name : "POI",
  hasExplicitName: typeof tags.name === "string",
});

describe("mapGeoapifyFeatures", () => {
  it("maps GeoJSON coordinates and categories to the POI shape", () => {
    const pois = mapGeoapifyFeatures(
      {
        features: [
          {
            id: "geo-place-1",
            properties: {
              name: "Warung Makan",
              place_id: "geo-place-1",
              categories: ["catering.restaurant"],
            },
            geometry: {
              type: "Point",
              coordinates: [110.392, -7.051],
            },
          },
        ],
      },
      resolvePoiName
    );

    assert.deepEqual(
      pois.map(({ poi }) => poi),
      [
        {
          id: "geoapify/geo-place-1:food",
          name: "Warung Makan",
          category: "food",
          lat: -7.051,
          lng: 110.392,
        },
      ]
    );
  });

  it("only maps stationery results to copyshops when the name indicates printing", () => {
    const pois = mapGeoapifyFeatures(
      {
        features: [
          {
            properties: {
              name: "Fotokopi Maju",
              categories: ["commercial.stationery"],
            },
            geometry: { type: "Point", coordinates: [110.392, -7.051] },
          },
          {
            properties: {
              name: "Toko Alat Tulis",
              categories: ["commercial.stationery"],
            },
            geometry: { type: "Point", coordinates: [110.393, -7.052] },
          },
        ],
      },
      resolvePoiName
    );

    assert.equal(pois.length, 1);
    assert.equal(pois[0].poi.category, "copyshop");
    assert.equal(pois[0].poi.name, "Fotokopi Maju");
  });

  it("rejects malformed Geoapify responses", () => {
    assert.throws(
      () => mapGeoapifyFeatures({ elements: [] }, resolvePoiName),
      { message: "Format data Geoapify tidak valid." }
    );
  });
});

describe("Overpass POI helpers", () => {
  it("maps multi-tag OSM objects into separate POIs with unique category IDs", () => {
    const pois = mapOverpassElements({
      elements: [
        {
          type: "node",
          id: 1001,
          lat: -7.051,
          lon: 110.392,
          tags: {
            shop: "convenience",
            amenity: "atm",
            name: "Indomaret Sekaran",
          },
        },
      ],
    });

    assert.equal(pois.length, 2);
    assert.deepEqual(pois, [
      {
        id: "node/1001:atm",
        name: "Indomaret Sekaran",
        category: "atm",
        lat: -7.051,
        lng: 110.392,
      },
      {
        id: "node/1001:convenience",
        name: "Indomaret Sekaran",
        category: "convenience",
        lat: -7.051,
        lng: 110.392,
      },
    ]);
  });

  it("resolves POI names with fallback priority and formats ATM operator names", () => {
    assert.deepEqual(
      getPoiName(
        { name: "Warung Barokah", brand: "Brand X", operator: "Op Y" },
        "food"
      ),
      { name: "Warung Barokah", hasExplicitName: true }
    );

    assert.deepEqual(
      getPoiName({ brand: "Alfamart", operator: "PT Sumber Alfaria" }, "convenience"),
      { name: "Alfamart", hasExplicitName: false }
    );

    assert.deepEqual(
      getPoiName({ operator: "Koperasi UNNES" }, "copyshop"),
      { name: "Koperasi UNNES", hasExplicitName: false }
    );

    assert.deepEqual(getPoiName({}, "laundry"), {
      name: "Laundry",
      hasExplicitName: false,
    });

    assert.deepEqual(getPoiName({ operator: "BRI" }, "atm"), {
      name: "ATM BRI",
      hasExplicitName: false,
    });

    assert.deepEqual(getPoiName({ operator: "ATM Mandiri" }, "atm"), {
      name: "ATM Mandiri",
      hasExplicitName: false,
    });

    assert.deepEqual(getPoiName({}, "atm"), {
      name: "ATM & Bank",
      hasExplicitName: false,
    });
  });

  it("deduplicates spatial duplicates within 25 meters while keeping explicit names and ways", () => {
    const candidates: MappedPoi[] = [
      {
        poi: {
          id: "node/1:food",
          name: "Tempat makan",
          category: "food",
          lat: -7.051,
          lng: 110.392,
        },
        hasExplicitName: false,
        elementType: "node",
        metadataCount: 1,
      },
      {
        poi: {
          id: "way/2:food",
          name: "Tempat makan",
          category: "food",
          lat: -7.05105,
          lng: 110.39205,
        },
        hasExplicitName: false,
        elementType: "way",
        metadataCount: 1,
      },
      {
        poi: {
          id: "node/3:pharmacy",
          name: "Apotek Sehat",
          category: "pharmacy",
          lat: -7.052,
          lng: 110.393,
        },
        hasExplicitName: true,
        elementType: "node",
        metadataCount: 2,
      },
      {
        poi: {
          id: "way/4:pharmacy",
          name: "Apotek",
          category: "pharmacy",
          lat: -7.05205,
          lng: 110.39305,
        },
        hasExplicitName: false,
        elementType: "way",
        metadataCount: 1,
      },
      {
        poi: {
          id: "node/5:food",
          name: "Cafe Sekaran",
          category: "food",
          lat: -7.054,
          lng: 110.395,
        },
        hasExplicitName: true,
        elementType: "node",
        metadataCount: 2,
      },
    ];

    const deduped = deduplicatePois(candidates);

    assert.deepEqual(
      deduped.map((poi) => poi.id),
      ["node/3:pharmacy", "node/5:food", "way/2:food"]
    );
  });

  it("formats Overpass QL queries using nwr selectors and 10s timeout", () => {
    const query = buildOverpassQuery({ lat: -7.0505, lng: 110.393 }, 1000);

    assert.ok(query.startsWith("[out:json][timeout:10];"));
    assert.ok(query.includes('nwr["shop"="laundry"]('));
    assert.ok(query.includes('nwr["amenity"="atm"]('));
    assert.ok(query.endsWith("out center tags;"));
  });
});

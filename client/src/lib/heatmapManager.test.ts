import { describe, it, expect, beforeEach, vi } from "vitest";
import { HeatmapManager } from "./heatmapManager";

// Mock Google Maps
const mockHeatmapLayer = vi.fn();
const mockSetData = vi.fn();
const mockSetMap = vi.fn();
const mockSetOptions = vi.fn();
const mockGetMap = vi.fn();

vi.stubGlobal("google", {
  maps: {
    visualization: {
      HeatmapLayer: mockHeatmapLayer,
    },
    LatLng: class {
      constructor(public lat: number, public lng: number) {}
    },
  },
});

describe("HeatmapManager", () => {
  let mockMap: any;
  let heatmapManager: HeatmapManager;

  beforeEach(() => {
    mockMap = {};
    heatmapManager = new HeatmapManager(mockMap);
    mockHeatmapLayer.mockClear();
    mockSetData.mockClear();
    mockSetMap.mockClear();
    mockSetOptions.mockClear();
    mockGetMap.mockClear();

    // Setup mock return values
    mockHeatmapLayer.mockReturnValue({
      setData: mockSetData,
      setMap: mockSetMap,
      setOptions: mockSetOptions,
      getMap: mockGetMap,
    });
  });

  describe("showHeatmap", () => {
    it("should create a new heatmap layer if not exists", () => {
      const points = [
        new (google.maps as any).LatLng(35.6762, 139.6503),
      ];

      heatmapManager.showHeatmap(points);

      expect(mockHeatmapLayer).toHaveBeenCalled();
      const callArgs = mockHeatmapLayer.mock.calls[0][0];
      expect(callArgs.data).toBe(points);
      expect(callArgs.map).toBe(mockMap);
    });

    it("should update existing heatmap data", () => {
      const points1 = [new (google.maps as any).LatLng(35.6762, 139.6503)];
      const points2 = [
        new (google.maps as any).LatLng(35.6762, 139.6503),
        new (google.maps as any).LatLng(34.6937, 135.5023),
      ];

      heatmapManager.showHeatmap(points1);
      heatmapManager.showHeatmap(points2);

      expect(mockSetData).toHaveBeenCalledWith(points2);
    });
  });

  describe("hideHeatmap", () => {
    it("should hide the heatmap", () => {
      const points = [new (google.maps as any).LatLng(35.6762, 139.6503)];

      heatmapManager.showHeatmap(points);
      heatmapManager.hideHeatmap();

      expect(mockSetMap).toHaveBeenCalledWith(null);
    });
  });

  describe("isVisible", () => {
    it("should return false when heatmap is not shown", () => {
      expect(heatmapManager.isVisible()).toBe(false);
    });

    it("should return true when heatmap is shown", () => {
      const points = [new (google.maps as any).LatLng(35.6762, 139.6503)];
      mockGetMap.mockReturnValue(mockMap);

      heatmapManager.showHeatmap(points);

      expect(heatmapManager.isVisible()).toBe(true);
    });

    it("should return false after hiding heatmap", () => {
      const points = [new (google.maps as any).LatLng(35.6762, 139.6503)];
      mockGetMap.mockReturnValue(mockMap);

      heatmapManager.showHeatmap(points);
      mockGetMap.mockReturnValue(null);
      heatmapManager.hideHeatmap();

      expect(heatmapManager.isVisible()).toBe(false);
    });
  });

  describe("toggleHeatmap", () => {
    it("should show heatmap if not visible", () => {
      const points = [new (google.maps as any).LatLng(35.6762, 139.6503)];
      mockGetMap.mockReturnValue(null);

      heatmapManager.toggleHeatmap(points);

      expect(mockHeatmapLayer).toHaveBeenCalled();
    });

    it("should hide heatmap if visible", () => {
      const points = [new (google.maps as any).LatLng(35.6762, 139.6503)];
      mockGetMap.mockReturnValue(mockMap);

      heatmapManager.showHeatmap(points);
      heatmapManager.toggleHeatmap(points);

      expect(mockSetMap).toHaveBeenCalledWith(null);
    });
  });

  describe("updateHeatmapOptions", () => {
    it("should update heatmap options", () => {
      const points = [new (google.maps as any).LatLng(35.6762, 139.6503)];
      const options = { radius: 50, opacity: 0.5 };

      heatmapManager.showHeatmap(points);
      heatmapManager.updateHeatmapOptions(options);

      expect(mockSetOptions).toHaveBeenCalledWith(options);
    });
  });
});

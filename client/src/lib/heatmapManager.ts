/**
 * ヒートマップレイヤーを管理するクラス
 * Google Maps Visualization ライブラリを使用して空き家の密度を表示
 */
export class HeatmapManager {
  private heatmap: google.maps.visualization.HeatmapLayer | null = null;
  private map: google.maps.Map;

  constructor(map: google.maps.Map) {
    this.map = map;
  }

  /**
   * ヒートマップを表示
   * @param points - 表示するポイント（緯度経度）の配列
   */
  showHeatmap(points: google.maps.LatLng[]) {
    if (!this.heatmap) {
      this.heatmap = new google.maps.visualization.HeatmapLayer({
        data: points,
        map: this.map,
        radius: 30,
        opacity: 0.7,
        dissipating: true,
        maxIntensity: 100,
        gradient: [
          "rgba(0, 255, 255, 0)",
          "rgba(0, 255, 255, 1)",
          "rgba(0, 191, 255, 1)",
          "rgba(0, 127, 255, 1)",
          "rgba(0, 63, 255, 1)",
          "rgba(0, 0, 255, 1)",
          "rgba(0, 0, 223, 1)",
          "rgba(0, 0, 191, 1)",
          "rgba(0, 0, 159, 1)",
          "rgba(0, 0, 127, 1)",
          "rgba(63, 0, 91, 1)",
          "rgba(127, 0, 63, 1)",
          "rgba(191, 0, 31, 1)",
          "rgba(255, 0, 0, 1)",
        ],
      });
    } else {
      this.heatmap.setData(points);
    }
  }

  /**
   * ヒートマップを非表示
   */
  hideHeatmap() {
    if (this.heatmap) {
      this.heatmap.setMap(null);
      this.heatmap = null;
    }
  }

  /**
   * ヒートマップの表示状態を切り替え
   */
  toggleHeatmap(points: google.maps.LatLng[]) {
    if (this.heatmap && this.heatmap.getMap() !== null) {
      this.hideHeatmap();
    } else {
      this.showHeatmap(points);
    }
  }

  /**
   * ヒートマップが表示されているかを確認
   */
  isVisible(): boolean {
    return this.heatmap !== null && this.heatmap.getMap() !== null;
  }

  /**
   * ヒートマップのパラメータを更新
   */
  updateHeatmapOptions(options: Partial<google.maps.visualization.HeatmapLayerOptions>) {
    if (this.heatmap) {
      this.heatmap.setOptions(options);
    }
  }
}

const VENCIMIENTO_MAP = {
  'FE': 'FE', 'AB': 'AB', 'JU': 'JU', 'AG': 'AG', 'OC': 'OC', 'DI': 'DI',
  'F':  'FE', 'A':  'AB', 'J':  'JU', 'G':  'AG', 'O':  'OC', 'D':  'DI'
};
const VENCIMIENTO_LABELS = {
  'FE': 'Febrero', 'AB': 'Abril', 'JU': 'Junio',
  'AG': 'Agosto',  'OC': 'Octubre', 'DI': 'Diciembre'
};
const VENCIMIENTO_MONTHS = {
  'FE': 1, 'AB': 3, 'JU': 5, 'AG': 7, 'OC': 9, 'DI': 11
};

function getVencimientoFromTicker(especie) {
  const suffix = especie.replace(/^[A-Z]+\d+/, '');
  return VENCIMIENTO_MAP[suffix] ?? null;
}

function calcOpexDateKeyForVencimiento(canonical) {
  const month = VENCIMIENTO_MONTHS[canonical];

  if (month === undefined) {
    return null;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  function thirdFriday(year, m) {
    const d = new Date(year, m, 1);
    d.setDate(1 + (5 - d.getDay() + 7) % 7 + 14);
    return d;
  }

  let d = thirdFriday(today.getFullYear(), month);

  // Only advance to next year after ~60 days (one full bimonthly cycle),
  // so an opex that just expired still shows the correct year in the combo label.
  const sixtyDaysAgo = new Date(today.getTime() - 60 * 24 * 60 * 60 * 1000);
  if (d < sixtyDaysAgo) {
    d = thirdFriday(today.getFullYear() + 1, month);
  }

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function _calcOpexDate() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  function thirdFriday(year, month) {
    const d = new Date(year, month, 1);
    d.setDate(1 + (5 - d.getDay() + 7) % 7 + 14);
    return d;
  }
  let c = thirdFriday(today.getFullYear(), today.getMonth());
  if (c < today) c = thirdFriday(today.getFullYear(), today.getMonth() + 1);
  return `${c.getFullYear()}-${String(c.getMonth()+1).padStart(2,'0')}-${String(c.getDate()).padStart(2,'0')}`;
}

const CONFIG = {
  dataUrl: "https://script.google.com/macros/s/AKfycbx3U-DXD4soaIA1UjDnkCBu5c7DHxW8eptZiaHYMdH-HMyhAcDy_TT4mT-R9YLZfrxU/exec?endpoint=history&sheet=HMD",
  liveUrlBase: "https://script.google.com/macros/s/AKfycbx3U-DXD4soaIA1UjDnkCBu5c7DHxW8eptZiaHYMdH-HMyhAcDy_TT4mT-R9YLZfrxU/exec?endpoint=Live",
  storageKey: "panel-ggal-settings",
  dbName: "panel-ggal-cache",
  dbVersion: 1,
  dbStore: "datasets",
  dbKey: "history-HMD",
  dbKeyIntraday: "intraday-Intradiario",
  defaultLotes: 100,
  defaultRelation: 1.6,
  defaultRateDays: 365,
  defaultLiveConnection: "DMD_Bot",
  allowedLiveConnections: ["DMD_Bot", "DMD_Sabro"],
  currentOpexDate: _calcOpexDate(),
  defaultAutoRefreshEnabled: false,
  defaultAutoRefreshSeconds: 7,
  defaultCrossCount: 4,
  defaultStrikeRange: "near"
};

const state = {
  historyByDate: [],
  liveEntry: null,
  availableStrikes: [],
  sourceStats: null,
  viewMode: "table",
  charts: {},
  autoRefreshEnabled: false,
  autoRefreshSeconds: 7,
  liveConnection: "DMD_Bot",
  autoRefreshTimerId: null,
  countdownTimerId: null,
  nextRefreshAt: null,
  lastUpdatedAt: null,
  liveStatus: "Actualizando",
  isLoadingLive: false,
  chartVisibility: {},
  panels: {
    configCollapsed: false,
    statusCollapsed: false,
    legendCollapsed: false,
    tableCollapsed: false,
    ratesChartCollapsed: false,
    rateDiffChartCollapsed: false,
    ratioChartCollapsed: false,
    tasasCrossCollapsed: false,
    tasasVenCollapsed: false,
    tasasVrpCollapsed: false,
    tasasRankCollapsed: false,
    tasasThetaCollapsed: false,
    tasasSkewCollapsed: false,
    tasasTemporalCollapsed: false,
    tasasPrimaCollapsed: false,
    costoPrimaryChartCollapsed: false,
    spreadChartCollapsed: false,
    costoRiChartCollapsed: false,
    costoStraddleChartCollapsed: false,
    multipleTableCollapsed: false,
    multipleRatioChartCollapsed: false,
    multipleCostoChartCollapsed: false,
    multipleSpreadChartCollapsed: false,
    multipleCostoRiChartCollapsed: false,
    parametrosCollapsed: false,
    griegasTableCollapsed: false,
    griegasSimpleTableCollapsed: false,
    griegasPriceChartCollapsed: false,
    griegasIVChartCollapsed: false,
    griegasDeltaChartCollapsed: false,
    griegasGammaChartCollapsed: false,
    griegasVegaChartCollapsed: false,
    griegasThetaChartCollapsed: false,
    analizadorCallsCollapsed: false,
    analizadorPutsCollapsed: false,
    analizadorFigurasCollapsed: false,
    analizadorRecoCollapsed: false,
    liveChartCollapsed: false,
    showStatus: true,
    showConfig: true,
    showParametros: true,
    showLegend: true
  },
  optionTypes: {
    base1: "call",
    base2: "call"
  },
  multiSeries: [],
  multiSeriesExpanded: {},
  selectedVencimiento: null,
  availableVencimientos: [],
  rawPayload: null,
  rawLivePayload: null,
  intradayData: [],
  intradayLastTs: null,
  intradayLastFetchAt: null,
  isLoadingIntraday: false,
  liveChartTicker: null,
  liveChartMode: "single",
  liveChartParams: null,
  _costoRiChartData: null,
  _liveChart: null,
  _liveChartSeries: null,
  _liveChartFitted: false,
  selectedFechaDesde: null,
  griegasSelectedStrike: null,
  griegasSelectedStrike2: null,
  griegasOptionType: "call",
  griegasOptionType2: "call",
  griegasCruzar: false
};

const elements = {
  tableBody: document.getElementById("tableBody"),
  parametrosCard:             document.getElementById("parametrosCard"),
  parametrosCollapseButton:   document.getElementById("parametrosCollapseButton"),
  parametrosPanelBody:        document.getElementById("parametrosPanelBody"),
  parametrosCollapsedSummary: document.getElementById("parametrosCollapsedSummary"),
  statusMessage: document.getElementById("statusMessage"),
  statusMetaMessage: document.getElementById("statusMetaMessage"),
  statusUpdateMessage: document.getElementById("statusUpdateMessage"),
  statusCollapsedSummary: document.getElementById("statusCollapsedSummary"),
  legendCollapsedSummary: document.getElementById("legendCollapsedSummary"),
  tableSection: document.getElementById("tableSection"),
  tableCollapseButton: document.getElementById("tableCollapseButton"),
  tableExportButton: document.getElementById("tableExportButton"),
  tablePanelBody: document.getElementById("tablePanelBody"),
  tableCollapsedPreview: document.getElementById("tableCollapsedPreview"),
  chartsSection: document.getElementById("chartsSection"),
  costoPrimaryHeader: document.getElementById("costoPrimaryHeader"),
  spreadHeader: document.getElementById("spreadHeader"),
  costoRiHeader: document.getElementById("costoRiHeader"),
  costoStraddleHeader: document.getElementById("costoStraddleHeader"),
  tableModeButton: document.getElementById("tableModeButton"),
  chartModeButton: document.getElementById("chartModeButton"),
  multipleModeButton: document.getElementById("multipleModeButton"),
  configCollapseButton: document.getElementById("configCollapseButton"),
  configPanelBody: document.getElementById("configPanelBody"),
  statusCollapseButton: document.getElementById("statusCollapseButton"),
  statusPanelBody: document.getElementById("statusPanelBody"),
  legendCollapseButton: document.getElementById("legendCollapseButton"),
  legendPanelBody: document.getElementById("legendPanelBody"),
  autoRefreshCheckbox: document.getElementById("autoRefreshCheckbox"),
  autoRefreshSecondsSelect: document.getElementById("autoRefreshSecondsSelect"),
  liveConnectionSelect: document.getElementById("liveConnectionSelect"),
  base1TypeButton: document.getElementById("base1TypeButton"),
  base2TypeButton: document.getElementById("base2TypeButton"),
  base1Header: document.getElementById("base1Header"),
  base2Header: document.getElementById("base2Header"),
  veBase1Header: document.getElementById("veBase1Header"),
  veBase2Header: document.getElementById("veBase2Header"),
  rateBase1Header: document.getElementById("rateBase1Header"),
  rateBase2Header: document.getElementById("rateBase2Header"),
  newRateBase1Header: document.getElementById("newRateBase1Header"),
  newRateBase2Header: document.getElementById("newRateBase2Header"),
  base1Select: document.getElementById("base1Select"),
  base2Select: document.getElementById("base2Select"),
  swapBasesButton: document.getElementById("swapBasesButton"),
  lotesInput: document.getElementById("lotesInput"),
  relationInput: document.getElementById("relationInput"),
  rateDaysInput: document.getElementById("rateDaysInput"),
  strikeRangeField: document.getElementById("strikeRangeField"),
  strikeRangeSelect: document.getElementById("strikeRangeSelect"),
  fechaDesdeField: document.getElementById("fechaDesdeField"),
  base1Field: document.getElementById("base1Field"),
  swapField: document.getElementById("swapField"),
  base2Field: document.getElementById("base2Field"),
  lotesField: document.getElementById("lotesField"),
  relationField: document.getElementById("relationField"),
  rateDaysField: document.getElementById("rateDaysField"),
  crossCountField: document.getElementById("crossCountField"),
  crossCountInput: document.getElementById("crossCountInput"),
  reloadButton: document.getElementById("reloadButton"),
  refreshButton: document.getElementById("refreshButton"),
  ratesChartCard: document.getElementById("ratesChartCard"),
  ratesChartCollapseButton: document.getElementById("ratesChartCollapseButton"),
  ratesChartPanelBody: document.getElementById("ratesChartPanelBody"),
  rateDiffChartCard: document.getElementById("rateDiffChartCard"),
  rateDiffChartCollapseButton: document.getElementById("rateDiffChartCollapseButton"),
  rateDiffChartPanelBody: document.getElementById("rateDiffChartPanelBody"),
  ratioChartCard: document.getElementById("ratioChartCard"),
  ratioChartCollapseButton: document.getElementById("ratioChartCollapseButton"),
  ratioChartPanelBody: document.getElementById("ratioChartPanelBody"),
  costoPrimaryChartCard: document.getElementById("costoPrimaryChartCard"),
  costoPrimaryChartCollapseButton: document.getElementById("costoPrimaryChartCollapseButton"),
  costoPrimaryChartPanelBody: document.getElementById("costoPrimaryChartPanelBody"),
  spreadChartCard: document.getElementById("spreadChartCard"),
  spreadChartCollapseButton: document.getElementById("spreadChartCollapseButton"),
  spreadChartPanelBody: document.getElementById("spreadChartPanelBody"),
  costoRiChartCard: document.getElementById("costoRiChartCard"),
  costoRiChartCollapseButton: document.getElementById("costoRiChartCollapseButton"),
  costoRiChartPanelBody: document.getElementById("costoRiChartPanelBody"),
  costoStraddleChartCard: document.getElementById("costoStraddleChartCard"),
  costoStraddleChartCollapseButton: document.getElementById("costoStraddleChartCollapseButton"),
  costoStraddleChartPanelBody: document.getElementById("costoStraddleChartPanelBody"),
  ratesChartTitle: document.getElementById("ratesChartTitle"),
  rateDiffChartTitle: document.getElementById("rateDiffChartTitle"),
  ratioChartTitle: document.getElementById("ratioChartTitle"),
  costoBullChartTitle: document.getElementById("costoBullChartTitle"),
  spreadChartTitle: document.getElementById("spreadChartTitle"),
  costoRiChartTitle: document.getElementById("costoRiChartTitle"),
  costoStraddleChartTitle: document.getElementById("costoStraddleChartTitle"),
  ratesChart: document.getElementById("ratesChart"),
  rateDiffChart: document.getElementById("rateDiffChart"),
  ratioChart: document.getElementById("ratioChart"),
  costoBullChart: document.getElementById("costoBullChart"),
  spreadChart: document.getElementById("spreadChart"),
  costoRiChart: document.getElementById("costoRiChart"),
  costoStraddleChart: document.getElementById("costoStraddleChart"),
  multipleSection: document.getElementById("multipleSection"),
  multipleTableSection: document.getElementById("multipleTableSection"),
  multipleTableCollapseButton: document.getElementById("multipleTableCollapseButton"),
  multipleTablePanelBody: document.getElementById("multipleTablePanelBody"),
  multipleTableBody: document.getElementById("multipleTableBody"),
  multipleChartsSection: document.getElementById("multipleChartsSection"),
  multipleCostoPrimaryHeader: document.getElementById("multipleCostoPrimaryHeader"),
  multipleSpreadHeader: document.getElementById("multipleSpreadHeader"),
  multipleCostoRiHeader: document.getElementById("multipleCostoRiHeader"),
  multipleCostoStraddleHeader: document.getElementById("multipleCostoStraddleHeader"),
  multipleRatioChartTitle: document.getElementById("multipleRatioChartTitle"),
  multipleCostoChartTitle: document.getElementById("multipleCostoChartTitle"),
  multipleSpreadChartTitle: document.getElementById("multipleSpreadChartTitle"),
  multipleCostoRiChartTitle: document.getElementById("multipleCostoRiChartTitle"),
  multipleRatioChartCard: document.getElementById("multipleRatioChartCard"),
  multipleRatioChartCollapseButton: document.getElementById("multipleRatioChartCollapseButton"),
  multipleRatioChartPanelBody: document.getElementById("multipleRatioChartPanelBody"),
  multipleCostoChartCard: document.getElementById("multipleCostoChartCard"),
  multipleCostoChartCollapseButton: document.getElementById("multipleCostoChartCollapseButton"),
  multipleCostoChartPanelBody: document.getElementById("multipleCostoChartPanelBody"),
  multipleSpreadChartCard: document.getElementById("multipleSpreadChartCard"),
  multipleSpreadChartCollapseButton: document.getElementById("multipleSpreadChartCollapseButton"),
  multipleSpreadChartPanelBody: document.getElementById("multipleSpreadChartPanelBody"),
  multipleCostoRiChartCard: document.getElementById("multipleCostoRiChartCard"),
  multipleCostoRiChartCollapseButton: document.getElementById("multipleCostoRiChartCollapseButton"),
  multipleCostoRiChartPanelBody: document.getElementById("multipleCostoRiChartPanelBody"),
  multipleRatioChart: document.getElementById("multipleRatioChart"),
  multipleCostoChart: document.getElementById("multipleCostoChart"),
  multipleSpreadChart: document.getElementById("multipleSpreadChart"),
  multipleCostoRiChart: document.getElementById("multipleCostoRiChart"),
  chainModeButton: document.getElementById("chainModeButton"),
  chainSection: document.getElementById("chainSection"),
  chainTableBody: document.getElementById("chainTableBody"),
  ratioModeButton: document.getElementById("ratioModeButton"),
  ratioSection: document.getElementById("ratioSection"),
  ratioTableBody: document.getElementById("ratioTableBody"),
  tasasModeButton: document.getElementById("tasasModeButton"),
  tasasSection: document.getElementById("tasasSection"),
  tasasCrossChartCard: document.getElementById("tasasCrossChartCard"),
  tasasCrossCollapseButton: document.getElementById("tasasCrossCollapseButton"),
  tasasCrossChartPanelBody: document.getElementById("tasasCrossChartPanelBody"),
  tasasCrossChartTitle: document.getElementById("tasasCrossChartTitle"),
  tasasCrossChart: document.getElementById("tasasCrossChart"),
  tasasVenChartCard: document.getElementById("tasasVenChartCard"),
  tasasVenCollapseButton: document.getElementById("tasasVenCollapseButton"),
  tasasVenChartPanelBody: document.getElementById("tasasVenChartPanelBody"),
  tasasVenChartTitle: document.getElementById("tasasVenChartTitle"),
  tasasVenChart: document.getElementById("tasasVenChart"),
  tasasVrpChartCard: document.getElementById("tasasVrpChartCard"),
  tasasVrpCollapseButton: document.getElementById("tasasVrpCollapseButton"),
  tasasVrpChartPanelBody: document.getElementById("tasasVrpChartPanelBody"),
  tasasVrpChartTitle: document.getElementById("tasasVrpChartTitle"),
  tasasVrpChart: document.getElementById("tasasVrpChart"),
  tasasRankChartCard: document.getElementById("tasasRankChartCard"),
  tasasRankCollapseButton: document.getElementById("tasasRankCollapseButton"),
  tasasRankChartPanelBody: document.getElementById("tasasRankChartPanelBody"),
  tasasRankChartTitle: document.getElementById("tasasRankChartTitle"),
  tasasRankChart: document.getElementById("tasasRankChart"),
  tasasThetaChartCard: document.getElementById("tasasThetaChartCard"),
  tasasThetaCollapseButton: document.getElementById("tasasThetaCollapseButton"),
  tasasThetaChartPanelBody: document.getElementById("tasasThetaChartPanelBody"),
  tasasThetaChartTitle: document.getElementById("tasasThetaChartTitle"),
  tasasThetaChart: document.getElementById("tasasThetaChart"),
  tasasSkewChartCard: document.getElementById("tasasSkewChartCard"),
  tasasSkewCollapseButton: document.getElementById("tasasSkewCollapseButton"),
  tasasSkewChartPanelBody: document.getElementById("tasasSkewChartPanelBody"),
  tasasSkewChartTitle: document.getElementById("tasasSkewChartTitle"),
  tasasSkewChart: document.getElementById("tasasSkewChart"),
  tasasTemporalChartCard: document.getElementById("tasasTemporalChartCard"),
  tasasTemporalCollapseButton: document.getElementById("tasasTemporalCollapseButton"),
  tasasTemporalChartPanelBody: document.getElementById("tasasTemporalChartPanelBody"),
  tasasTemporalChartTitle: document.getElementById("tasasTemporalChartTitle"),
  tasasTemporalChart: document.getElementById("tasasTemporalChart"),
  tasasPrimaChartCard: document.getElementById("tasasPrimaChartCard"),
  tasasPrimaCollapseButton: document.getElementById("tasasPrimaCollapseButton"),
  tasasPrimaChartPanelBody: document.getElementById("tasasPrimaChartPanelBody"),
  tasasPrimaChartTitle: document.getElementById("tasasPrimaChartTitle"),
  tasasPrimaChart: document.getElementById("tasasPrimaChart"),
  vencimientoSelect: document.getElementById("vencimientoSelect"),
  fechaDesdeSelect: document.getElementById("fechaDesdeSelect"),
  griegasModeButton: document.getElementById("griegasModeButton"),
  griegasSection: document.getElementById("griegasSection"),
  griegasTableBody: document.getElementById("griegasTableBody"),
  tasaRField: document.getElementById("tasaRField"),
  tasaRInput: document.getElementById("tasaRInput"),
  ggalOverrideField: document.getElementById("ggalOverrideField"),
  ggalOverrideLabel: document.getElementById("ggalOverrideLabel"),
  ggalOverrideInput: document.getElementById("ggalOverrideInput"),
  griegasTypeField:             document.getElementById("griegasTypeField"),
  griegasTypeButton:            document.getElementById("griegasTypeButton"),
  griegasStrikeSelect:          document.getElementById("griegasStrikeSelect"),
  griegasCruzarCheck:           document.getElementById("griegasCruzarCheck"),
  griegasSwapField:             document.getElementById("griegasSwapField"),
  griegasSwapButton:            document.getElementById("griegasSwapButton"),
  griegasBase2Field:            document.getElementById("griegasBase2Field"),
  griegasBase2TypeButton:       document.getElementById("griegasBase2TypeButton"),
  griegasBase2Select:           document.getElementById("griegasBase2Select"),
  griegasTableCollapseButton:   document.getElementById("griegasTableCollapseButton"),
  griegasTablePanelBody:        document.getElementById("griegasTablePanelBody"),
  griegasSimpleCard:            document.getElementById("griegasSimpleCard"),
  griegasSimpleTableCollapseButton: document.getElementById("griegasSimpleTableCollapseButton"),
  griegasSimpleTablePanelBody:  document.getElementById("griegasSimpleTablePanelBody"),
  griegasSimpleTableBody:       document.getElementById("griegasSimpleTableBody"),
  griegasIVChartCard:             document.getElementById("griegasIVChartCard"),
  griegasPriceChartTitle:         document.getElementById("griegasPriceChartTitle"),
  griegasPriceChartCollapseButton:document.getElementById("griegasPriceChartCollapseButton"),
  griegasPriceChartPanelBody:     document.getElementById("griegasPriceChartPanelBody"),
  griegasPriceChart:              document.getElementById("griegasPriceChart"),
  griegasIVChartTitle:            document.getElementById("griegasIVChartTitle"),
  griegasIVChartCollapseButton:   document.getElementById("griegasIVChartCollapseButton"),
  griegasIVChartPanelBody:        document.getElementById("griegasIVChartPanelBody"),
  griegasIVChart:                 document.getElementById("griegasIVChart"),
  griegasDeltaChartTitle:         document.getElementById("griegasDeltaChartTitle"),
  griegasDeltaChartCollapseButton:document.getElementById("griegasDeltaChartCollapseButton"),
  griegasDeltaChartPanelBody:     document.getElementById("griegasDeltaChartPanelBody"),
  griegasDeltaChart:              document.getElementById("griegasDeltaChart"),
  griegasGammaChartTitle:         document.getElementById("griegasGammaChartTitle"),
  griegasGammaChartCollapseButton:document.getElementById("griegasGammaChartCollapseButton"),
  griegasGammaChartPanelBody:     document.getElementById("griegasGammaChartPanelBody"),
  griegasGammaChart:              document.getElementById("griegasGammaChart"),
  griegasVegaChartTitle:          document.getElementById("griegasVegaChartTitle"),
  griegasVegaChartCollapseButton: document.getElementById("griegasVegaChartCollapseButton"),
  griegasVegaChartPanelBody:      document.getElementById("griegasVegaChartPanelBody"),
  griegasVegaChart:               document.getElementById("griegasVegaChart"),
  griegasThetaChartTitle:         document.getElementById("griegasThetaChartTitle"),
  griegasThetaChartCollapseButton:document.getElementById("griegasThetaChartCollapseButton"),
  griegasThetaChartPanelBody:     document.getElementById("griegasThetaChartPanelBody"),
  griegasThetaChart:              document.getElementById("griegasThetaChart"),
  dteField: document.getElementById("dteField"),
  dteLabel: document.getElementById("dteLabel"),
  dteInput: document.getElementById("dteInput"),
  statusCard: document.getElementById("statusCard"),
  configCard: document.getElementById("configCard"),
  legendCard: document.getElementById("legendCard"),
  settingsButton: document.getElementById("settingsButton"),
  panelSettingsModal: document.getElementById("panelSettingsModal"),
  modalCloseButton: document.getElementById("modalCloseButton"),
  showStatusCheck: document.getElementById("showStatusCheck"),
  showConfigCheck: document.getElementById("showConfigCheck"),
  showParametrosCheck: document.getElementById("showParametrosCheck"),
  showLegendCheck: document.getElementById("showLegendCheck"),
  statusHideButton: document.getElementById("statusHideButton"),
  configHideButton: document.getElementById("configHideButton"),
  parametrosHideButton: document.getElementById("parametrosHideButton"),
  legendHideButton: document.getElementById("legendHideButton"),
  analizadorModeButton: document.getElementById("analizadorModeButton"),
  analizadorSection: document.getElementById("analizadorSection"),
  analizadorCallsCollapseButton: document.getElementById("analizadorCallsCollapseButton"),
  analizadorCallsPanelBody: document.getElementById("analizadorCallsPanelBody"),
  analizadorCallsBody: document.getElementById("analizadorCallsBody"),
  analizadorPutsCollapseButton: document.getElementById("analizadorPutsCollapseButton"),
  analizadorPutsPanelBody: document.getElementById("analizadorPutsPanelBody"),
  analizadorPutsBody: document.getElementById("analizadorPutsBody"),
  analizadorFigurasCollapseButton: document.getElementById("analizadorFigurasCollapseButton"),
  analizadorFigurasPanelBody: document.getElementById("analizadorFigurasPanelBody"),
  analizadorFigurasBody: document.getElementById("analizadorFigurasBody"),
  analizadorRecoCollapseButton: document.getElementById("analizadorRecoCollapseButton"),
  analizadorRecoPanelBody: document.getElementById("analizadorRecoPanelBody"),
  analizadorRecoBody: document.getElementById("analizadorRecoBody"),
  analizadorFiltersField: document.getElementById("analizadorFiltersField"),
  analizadorFilterBarata: document.getElementById("analizadorFilterBarata"),
  analizadorFilterCara: document.getElementById("analizadorFilterCara"),
  analizadorFilterNeutral: document.getElementById("analizadorFilterNeutral"),
  analizadorFilterSinHistorial: document.getElementById("analizadorFilterSinHistorial"),
  analizadorTooltipEl: document.getElementById("analizadorTooltipEl"),
  distanciaFigurasField: document.getElementById("distanciaFigurasField"),
  distanciaFigurasSelect: document.getElementById("distanciaFigurasSelect"),
  liveChartModeButton:    document.getElementById("liveChartModeButton"),
  liveChartSection:       document.getElementById("liveChartSection"),
  liveChartCollapseButton: document.getElementById("liveChartCollapseButton"),
  liveChartPanelBody:     document.getElementById("liveChartPanelBody"),
  liveChartPurgeButton:   document.getElementById("liveChartPurgeButton"),
  liveChartTickerSelect:  document.getElementById("liveChartTickerSelect")
};

elements.tableModeButton.addEventListener("click", () => setViewMode("table"));
elements.chartModeButton.addEventListener("click", () => setViewMode("chart"));
elements.multipleModeButton.addEventListener("click", () => setViewMode("multiple"));
elements.chainModeButton.addEventListener("click", () => setViewMode("chain"));
elements.ratioModeButton.addEventListener("click", () => setViewMode("ratio"));
elements.tasasModeButton.addEventListener("click", () => setViewMode("tasas"));
elements.griegasModeButton.addEventListener("click", () => setViewMode("griegas"));
elements.analizadorModeButton.addEventListener("click", () => setViewMode("analizador"));
elements.liveChartModeButton.addEventListener("click", () => setViewMode("livechart"));
elements.liveChartCollapseButton.addEventListener("click", () => togglePanel("liveChartCollapsed"));
elements.liveChartPurgeButton.addEventListener("click", () => purgeIntradayData());
elements.liveChartTickerSelect.addEventListener("change", () => {
  state.liveChartMode = "single";
  state.liveChartParams = null;
  state.liveChartTicker = elements.liveChartTickerSelect.value;
  state._liveChartFitted = false;
  renderLiveChart();
});
elements.analizadorFilterBarata.addEventListener("change", () => { persistSettings({}); renderAnalizador(); });
elements.analizadorFilterCara.addEventListener("change", () => { persistSettings({}); renderAnalizador(); });
elements.analizadorFilterNeutral.addEventListener("change", () => { persistSettings({}); renderAnalizador(); });
elements.analizadorFilterSinHistorial.addEventListener("change", () => { persistSettings({}); renderAnalizador(); });
elements.distanciaFigurasSelect.addEventListener("change", () => { persistSettings({}); renderAnalizador(); });
elements.tasaRInput.addEventListener("input", renderTable);
elements.ggalOverrideLabel.addEventListener("dblclick", () => {
  if (!elements.ggalOverrideInput.hidden) {
    elements.ggalOverrideInput.hidden = true;
    elements.ggalOverrideInput.value = "";
  } else {
    elements.ggalOverrideInput.value = Math.round(getGreeksGgal());
    elements.ggalOverrideInput.hidden = false;
    elements.ggalOverrideInput.focus();
  }
  renderTable();
});
elements.ggalOverrideInput.addEventListener("input", () => {
  if (elements.ggalOverrideInput.value === "") {
    elements.ggalOverrideInput.hidden = true;
  }
  renderTable();
});
elements.dteLabel.addEventListener("dblclick", () => {
  if (!elements.dteInput.hidden) {
    elements.dteInput.hidden = true;
    elements.dteInput.value = "";
  } else {
    const dte = getDaysToOpex(getTodayDateKey());
    elements.dteInput.value = Number.isFinite(dte) ? String(dte) : "";
    elements.dteInput.hidden = false;
    elements.dteInput.focus();
  }
  renderTable();
});
elements.dteInput.addEventListener("input", () => {
  if (elements.dteInput.value === "") {
    elements.dteInput.hidden = true;
  }
  renderTable();
});
elements.configCollapseButton.addEventListener("click", () => togglePanel("configCollapsed"));
elements.parametrosCollapseButton.addEventListener("click", () => togglePanel("parametrosCollapsed"));
elements.statusCollapseButton.addEventListener("click", () => togglePanel("statusCollapsed"));
elements.legendCollapseButton.addEventListener("click", () => togglePanel("legendCollapsed"));
elements.statusHideButton.addEventListener("click", () => {
  state.panels.showStatus = false;
  elements.showStatusCheck.checked = false;
  syncPanelCards();
  persistSettings({});
});
elements.configHideButton.addEventListener("click", () => {
  state.panels.showConfig = false;
  elements.showConfigCheck.checked = false;
  syncPanelCards();
  persistSettings({});
});
elements.parametrosHideButton.addEventListener("click", () => {
  state.panels.showParametros = false;
  elements.showParametrosCheck.checked = false;
  syncPanelCards();
  persistSettings({});
});
elements.legendHideButton.addEventListener("click", () => {
  state.panels.showLegend = false;
  elements.showLegendCheck.checked = false;
  syncPanelCards();
  persistSettings({});
});
elements.tableCollapseButton.addEventListener("click", () => togglePanel("tableCollapsed"));
elements.tableExportButton.addEventListener("click", exportTableToClipboard);
elements.griegasTableCollapseButton.addEventListener("click", () => togglePanel("griegasTableCollapsed"));
elements.griegasSimpleTableCollapseButton.addEventListener("click", () => togglePanel("griegasSimpleTableCollapsed"));
elements.griegasPriceChartCollapseButton.addEventListener("click", () => togglePanel("griegasPriceChartCollapsed"));
elements.griegasIVChartCollapseButton.addEventListener("click", () => togglePanel("griegasIVChartCollapsed"));
elements.griegasDeltaChartCollapseButton.addEventListener("click", () => togglePanel("griegasDeltaChartCollapsed"));
elements.griegasGammaChartCollapseButton.addEventListener("click", () => togglePanel("griegasGammaChartCollapsed"));
elements.griegasVegaChartCollapseButton.addEventListener("click", () => togglePanel("griegasVegaChartCollapsed"));
elements.griegasThetaChartCollapseButton.addEventListener("click", () => togglePanel("griegasThetaChartCollapsed"));
elements.analizadorCallsCollapseButton.addEventListener("click", () => togglePanel("analizadorCallsCollapsed"));
elements.analizadorPutsCollapseButton.addEventListener("click", () => togglePanel("analizadorPutsCollapsed"));
elements.analizadorFigurasCollapseButton.addEventListener("click", () => togglePanel("analizadorFigurasCollapsed"));
elements.analizadorRecoCollapseButton.addEventListener("click", () => togglePanel("analizadorRecoCollapsed"));
elements.griegasTypeButton.addEventListener("click", () => {
  state.griegasOptionType = state.griegasOptionType === "call" ? "put" : "call";
  updateOptionTypeButton(elements.griegasTypeButton, state.griegasOptionType);
  renderTable();
});
elements.griegasStrikeSelect.addEventListener("change", () => {
  const val = elements.griegasStrikeSelect.value;
  state.griegasSelectedStrike = val ? parseFloat(val) : null;
  renderTable();
});
elements.griegasCruzarCheck.addEventListener("change", () => {
  state.griegasCruzar = elements.griegasCruzarCheck.checked;
  syncGriegasCruzarUi();
  renderTable();
});
elements.griegasSwapButton.addEventListener("click", () => {
  const s1 = state.griegasSelectedStrike, s2 = state.griegasSelectedStrike2;
  const t1 = state.griegasOptionType, t2 = state.griegasOptionType2;
  state.griegasSelectedStrike  = s2; state.griegasSelectedStrike2 = s1;
  state.griegasOptionType      = t2; state.griegasOptionType2     = t1;
  elements.griegasStrikeSelect.value = s2 !== null ? String(s2) : "";
  elements.griegasBase2Select.value  = s1 !== null ? String(s1) : "";
  updateOptionTypeButton(elements.griegasTypeButton,      state.griegasOptionType);
  updateOptionTypeButton(elements.griegasBase2TypeButton, state.griegasOptionType2);
  renderTable();
});
elements.griegasBase2TypeButton.addEventListener("click", () => {
  state.griegasOptionType2 = state.griegasOptionType2 === "call" ? "put" : "call";
  updateOptionTypeButton(elements.griegasBase2TypeButton, state.griegasOptionType2);
  renderTable();
});
elements.griegasBase2Select.addEventListener("change", () => {
  const val = elements.griegasBase2Select.value;
  state.griegasSelectedStrike2 = val ? parseFloat(val) : null;
  renderTable();
});
elements.ratesChartCollapseButton.addEventListener("click", () => togglePanel("ratesChartCollapsed"));
elements.rateDiffChartCollapseButton.addEventListener("click", () => togglePanel("rateDiffChartCollapsed"));
elements.ratioChartCollapseButton.addEventListener("click", () => togglePanel("ratioChartCollapsed"));
elements.costoPrimaryChartCollapseButton.addEventListener("click", () => togglePanel("costoPrimaryChartCollapsed"));
elements.spreadChartCollapseButton.addEventListener("click", () => togglePanel("spreadChartCollapsed"));
elements.costoRiChartCollapseButton.addEventListener("click", () => togglePanel("costoRiChartCollapsed"));
elements.costoRiChart.addEventListener("dblclick", () => {
  state.liveChartMode = "costoRi";
  state._costoRiChartData = null;
  state._liveChartFitted = false;
  state.liveChartParams = {
    base1Strike: Number(elements.base1Select.value),
    base1Type: state.optionTypes.base1,
    base2Strike: Number(elements.base2Select.value),
    base2Type: state.optionTypes.base2,
    lotes: clampInteger(elements.lotesInput.value, 1, 500, CONFIG.defaultLotes),
    relation: clampDecimal(elements.relationInput.value, 0, 10, CONFIG.defaultRelation),
  };
  setViewMode("livechart");
});
elements.costoStraddleChartCollapseButton.addEventListener("click", () => togglePanel("costoStraddleChartCollapsed"));
elements.multipleTableCollapseButton.addEventListener("click", () => togglePanel("multipleTableCollapsed"));
elements.multipleRatioChartCollapseButton.addEventListener("click", () => togglePanel("multipleRatioChartCollapsed"));
elements.multipleCostoChartCollapseButton.addEventListener("click", () => togglePanel("multipleCostoChartCollapsed"));
elements.multipleSpreadChartCollapseButton.addEventListener("click", () => togglePanel("multipleSpreadChartCollapsed"));
elements.multipleCostoRiChartCollapseButton.addEventListener("click", () => togglePanel("multipleCostoRiChartCollapsed"));
elements.tasasCrossCollapseButton.addEventListener("click", () => togglePanel("tasasCrossCollapsed"));
elements.tasasVenCollapseButton.addEventListener("click", () => togglePanel("tasasVenCollapsed"));
elements.tasasVrpCollapseButton.addEventListener("click", () => togglePanel("tasasVrpCollapsed"));
elements.tasasRankCollapseButton.addEventListener("click", () => togglePanel("tasasRankCollapsed"));
elements.tasasThetaCollapseButton.addEventListener("click", () => togglePanel("tasasThetaCollapsed"));
elements.tasasSkewCollapseButton.addEventListener("click", () => togglePanel("tasasSkewCollapsed"));
elements.tasasTemporalCollapseButton.addEventListener("click", () => togglePanel("tasasTemporalCollapsed"));
elements.tasasPrimaCollapseButton.addEventListener("click", () => togglePanel("tasasPrimaCollapsed"));
elements.autoRefreshCheckbox.addEventListener("change", handleAutoRefreshSettingsChange);
elements.autoRefreshSecondsSelect.addEventListener("change", handleAutoRefreshSettingsChange);
elements.liveConnectionSelect.addEventListener("change", handleLiveConnectionChange);
elements.base1TypeButton.addEventListener("click", () => toggleOptionType(1));
elements.base2TypeButton.addEventListener("click", () => toggleOptionType(2));
elements.swapBasesButton.addEventListener("click", swapBases);
elements.base1Select.addEventListener("change", () => { resetFechaDesde(); renderTable(); });
elements.base2Select.addEventListener("change", () => { resetFechaDesde(); renderTable(); });
elements.lotesInput.addEventListener("input", renderTable);
elements.relationInput.addEventListener("change", handleRelationCommit);
elements.relationInput.addEventListener("blur", handleRelationCommit);
elements.rateDaysInput.addEventListener("input", renderTable);
elements.crossCountInput.addEventListener("input", renderTable);
elements.strikeRangeSelect.addEventListener("change", renderTable);
elements.reloadButton.addEventListener("click", reloadSheetData);
elements.refreshButton.addEventListener("click", reloadSheetData);
elements.multipleTableBody.addEventListener("click", handleMultipleTableClick);
elements.tableBody.addEventListener("dblclick", (e) => {
  const td = e.target.closest("td[data-fecha-raw]");
  if (!td) return;
  elements.fechaDesdeSelect.value = td.dataset.fechaRaw;
  handleFechaDesdeChange();
});
elements.vencimientoSelect.addEventListener("change", handleVencimientoChange);
elements.fechaDesdeSelect.addEventListener("change", handleFechaDesdeChange);
elements.settingsButton.addEventListener("click", () => {
  elements.showStatusCheck.checked = state.panels.showStatus;
  elements.showConfigCheck.checked = state.panels.showConfig;
  elements.showParametrosCheck.checked = state.panels.showParametros;
  elements.showLegendCheck.checked = state.panels.showLegend;
  elements.panelSettingsModal.hidden = false;
});
elements.modalCloseButton.addEventListener("click", () => {
  elements.panelSettingsModal.hidden = true;
});
elements.panelSettingsModal.addEventListener("click", (e) => {
  if (e.target === elements.panelSettingsModal) elements.panelSettingsModal.hidden = true;
});
elements.showStatusCheck.addEventListener("change", () => {
  state.panels.showStatus = elements.showStatusCheck.checked;
  syncPanelCards();
  persistSettings({});
});
elements.showConfigCheck.addEventListener("change", () => {
  state.panels.showConfig = elements.showConfigCheck.checked;
  syncPanelCards();
  persistSettings({});
});
elements.showParametrosCheck.addEventListener("change", () => {
  state.panels.showParametros = elements.showParametrosCheck.checked;
  syncPanelCards();
  persistSettings({});
});
elements.showLegendCheck.addEventListener("change", () => {
  state.panels.showLegend = elements.showLegendCheck.checked;
  syncPanelCards();
  persistSettings({});
});

applyStoredPanelStates();
loadSheetData();

async function loadSheetData() {
  setStatus("Cargando datos...");

  try {
    const cachedPayload = await readCachedPayload();

    if (cachedPayload) {
      try {
        hydrateFromPayload(cachedPayload, "local");
        state.lastUpdatedAt = new Date();
        state.liveStatus = "Actualizando";
        syncStatus();
        void loadLiveData();
        return;
      } catch (cacheError) {
        console.warn("Cache local invalida, se intentara fuente remota", cacheError);
      }
    }

    await fetchAndStoreRemoteData();
    void loadLiveData();
  } catch (error) {
    console.error(error);
    state.historyByDate = [];
    state.liveEntry = null;
    state.availableStrikes = [];
    state.sourceStats = null;
    renderTable();
    setStatus(`${error.message}.`, "");
  }
}

async function reloadSheetData() {
  setStatus("Recargando datos...");

  try {
    await clearCachedPayload();
    state.liveStatus = "Actualizando";
    await fetchAndStoreRemoteData();
    await loadLiveData();
  } catch (error) {
    console.error(error);
    state.liveStatus = "Error";
    syncStatus();
    setStatus(`${error.message}.`, "");
  }
}

async function fetchAndStoreRemoteData() {
  const response = await fetch(CONFIG.dataUrl, { cache: "no-store" });

  if (!response.ok) {
    throw new Error(`No se pudo leer la fuente online (${response.status})`);
  }

  const payload = await response.json();
  const parsed = parseHistoryPayload(payload);

  if (!parsed.historyByDate.length) {
    throw new Error("La fuente no devolvio filas utiles.");
  }

  await writeCachedPayload(payload);
  state.lastUpdatedAt = new Date();
  hydrateFromPayload(payload, "remoto");
}

function hydrateFromPayload(payload, sourceLabel) {
  state.rawPayload = payload;

  // Primer pase: descubrir vencimientos disponibles sin filtro
  const discovery = parseHistoryPayload(payload, null);
  state.availableVencimientos = discovery.availableVencimientos;

  // Auto-seleccionar el primer vencimiento (cronológico) si ninguno es válido
  const sortedVenc = getSortedVencimientos(state.availableVencimientos);
  if (!state.selectedVencimiento || !sortedVenc.includes(state.selectedVencimiento)) {
    state.selectedVencimiento = sortedVenc[0] ?? null;
  }

  // Segundo pase: parsear con el filtro definido
  const parsed = parseHistoryPayload(payload, state.selectedVencimiento);

  if (!parsed.historyByDate.length) {
    throw new Error("La fuente no devolvio filas utiles.");
  }

  parsed.sourceStats.source = sourceLabel;
  state.historyByDate = parsed.historyByDate;
  state.liveEntry = null;
  state.availableStrikes = parsed.availableStrikes;
  state.sourceStats = parsed.sourceStats;
  applyStoredSettings();
  populateBaseSelectors();
  populateVencimientoSelector();
  populateFechaDesdeSelector();
  renderTable();
}

async function loadLiveData() {
  if (state.isLoadingLive) return;
  state.isLoadingLive = true;
  try {
    state.liveStatus = "Actualizando";
    syncStatus();
    const todayKey = getTodayDateKey();
    const todayHistoryEntry = state.historyByDate.find((entry) => entry.fechaRaw === todayKey);

    let alreadyCovered = false;
    if (todayHistoryEntry) {
      const base1Strike = Number(elements.base1Select.value);
      const base2Strike = Number(elements.base2Select.value);
      if (Number.isFinite(base1Strike) && Number.isFinite(base2Strike)) {
        const b1Key = strikeKey(base1Strike);
        const b2Key = strikeKey(base2Strike);
        const b1TypeKey = state.optionTypes.base1 === "put" ? "puts" : "calls";
        const b2TypeKey = state.optionTypes.base2 === "put" ? "puts" : "calls";
        alreadyCovered = Number.isFinite(todayHistoryEntry.ggal) &&
          Number.isFinite(todayHistoryEntry[b1TypeKey]?.[b1Key]) &&
          Number.isFinite(todayHistoryEntry[b2TypeKey]?.[b2Key]);
      }
    }

    if (alreadyCovered) {
      // Sintetizar liveEntry desde el histórico de hoy para que Spread/Ratio chain puedan renderizar.
      // buildRowsByDate() ya evita duplicar la fila en la tabla porque compara fechaRaw.
      state.liveEntry = {
        fechaRaw: todayHistoryEntry.fechaRaw,
        ggal: todayHistoryEntry.ggal,
        calls: todayHistoryEntry.calls ?? {},
        puts: todayHistoryEntry.puts ?? {},
      };
      state.lastUpdatedAt = new Date();
      state.liveStatus = "Ok";
      renderTable();
      return;
    }

    const response = await fetch(getLiveUrl(), { cache: "no-store" });

    if (!response.ok) {
      throw new Error(`No se pudo leer la fuente live (${response.status})`);
    }

    const payload = await response.json();
    state.rawLivePayload = payload;
    state.liveEntry = parseLivePayload(payload, todayKey, getLatestHistoricalGgal());
    state.lastUpdatedAt = new Date();
    state.liveStatus = "Ok";
    renderTable();
  } catch (error) {
    console.warn("No se pudo cargar la fila live", error);
    state.liveStatus = "Error";
    renderTable();
  } finally {
    state.isLoadingLive = false;
  }
}

function populateBaseSelectors() {
  const optionsHtml = state.availableStrikes
    .map((strike) => `<option value="${strike}">${formatNumber(strike, 0)}</option>`)
    .join("");

  elements.base1Select.innerHTML = optionsHtml;
  elements.base2Select.innerHTML = optionsHtml;

  const storedSettings = readStoredSettings();
  const fallbackDefaults = getComputedDefaults();

  setSelectValue(elements.base1Select, storedSettings.base1, fallbackDefaults.base1);
  setSelectValue(elements.base2Select, storedSettings.base2, fallbackDefaults.base2);
}

function getSortedVencimientos(vencimientos) {
  return vencimientos.slice().sort((a, b) => {
    const da = calcOpexDateKeyForVencimiento(a) ?? "";
    const db = calcOpexDateKeyForVencimiento(b) ?? "";
    return da.localeCompare(db);
  });
}

function formatOpexShort(dateKey) {
  const [year, month, day] = dateKey.split("-");
  return `${day}/${month}/${year.slice(2)}`;
}

function populateVencimientoSelector() {
  const sorted = getSortedVencimientos(state.availableVencimientos);

  if (!sorted.length) {
    elements.vencimientoSelect.innerHTML = '<option value="">Sin datos</option>';
    return;
  }

  const options = sorted.map((v) => {
    const label = VENCIMIENTO_LABELS[v] ?? v;
    const opexKey = calcOpexDateKeyForVencimiento(v);
    const fullLabel = opexKey ? `${label} (${formatOpexShort(opexKey)})` : label;
    const selected = state.selectedVencimiento === v ? " selected" : "";
    return `<option value="${v}"${selected}>${fullLabel}</option>`;
  }).join("");

  elements.vencimientoSelect.innerHTML = options;
}

function handleVencimientoChange() {
  const intendedVencimiento = elements.vencimientoSelect.value || null;
  state.selectedVencimiento = intendedVencimiento;
  state.selectedFechaDesde = null;
  state.griegasSelectedStrike  = null;
  state.griegasSelectedStrike2 = null;
  elements.griegasStrikeSelect.value = "";
  elements.griegasBase2Select.value  = "";
  elements.dteInput.hidden = true;
  elements.dteInput.value = "";

  if (state.rawPayload) {
    // Re-parse history directly for the selected vencimiento, bypassing
    // hydrateFromPayload's auto-selection so the user's choice is always honored
    // even when the vencimiento exists only in live data and not in history.
    const parsed = parseHistoryPayload(state.rawPayload, intendedVencimiento);
    state.historyByDate = parsed.historyByDate;
    state.availableStrikes = parsed.availableStrikes;
    state.liveEntry = null;
    populateBaseSelectors();
    populateFechaDesdeSelector();
    renderTable();
  }

  if (state.rawLivePayload) {
    const todayKey = getTodayDateKey();
    state.liveEntry = parseLivePayload(state.rawLivePayload, todayKey, getLatestHistoricalGgal());
    populateVencimientoSelector();

    // When history has no rows for this vencimiento (e.g. OC just expired),
    // availableStrikes is empty. Populate it from the live entry so that
    // renderSpreadChain, renderRatioChain and renderGreeksChain can iterate.
    if (state.liveEntry && !state.availableStrikes.length) {
      state.availableStrikes = [
        ...new Set([
          ...Object.keys(state.liveEntry.calls).map(Number),
          ...Object.keys(state.liveEntry.puts).map(Number)
        ])
      ].sort((a, b) => a - b);
      populateBaseSelectors();
    }

    renderTable();

    // If the cached live payload had no data for this vencimiento, fetch fresh.
    if (!state.liveEntry) {
      void loadLiveData();
    }
  } else {
    // No cached live payload (e.g. initial load took the alreadyCovered shortcut),
    // so fetch fresh live data for the newly selected vencimiento.
    void loadLiveData();
  }
}

function populateFechaDesdeSelector() {
  const prevValue = state.selectedFechaDesde;
  const dates = state.historyByDate
    .map((entry) => entry.fechaRaw)
    .filter(Boolean)
    .sort();

  const options = [
    '<option value="">Todas</option>',
    ...dates.map((raw) => {
      const label = formatDate(raw);
      const selected = prevValue === raw ? " selected" : "";
      return `<option value="${raw}"${selected}>${label}</option>`;
    })
  ].join("");

  elements.fechaDesdeSelect.innerHTML = options;

  if (prevValue && dates.includes(prevValue)) {
    elements.fechaDesdeSelect.value = prevValue;
    state.selectedFechaDesde = prevValue;
  } else {
    state.selectedFechaDesde = null;
  }
}

function handleFechaDesdeChange() {
  state.selectedFechaDesde = elements.fechaDesdeSelect.value || null;
  renderTable();
}

function resetFechaDesde() {
  state.selectedFechaDesde = null;
  elements.fechaDesdeSelect.value = "";
}

function setSelectValue(select, preferredValue, fallbackValue) {
  const candidates = [preferredValue, fallbackValue]
    .filter((value) => Number.isFinite(Number(value)))
    .map((value) => String(Math.round(Number(value))));

  const hasOptions = Array.from(select.options);

  for (const candidate of candidates) {
    if (hasOptions.some((option) => option.value === candidate)) {
      select.value = candidate;
      return;
    }
  }

  if (select.options.length > 0) {
    select.selectedIndex = Math.min(select.options.length - 1, select === elements.base2Select ? 1 : 0);
  }
}

function renderTable() {
  const lotes = clampInteger(elements.lotesInput.value, 1, 500, CONFIG.defaultLotes);
  const relation = clampDecimal(elements.relationInput.value, 0, 10, CONFIG.defaultRelation);
  const rateDays = clampInteger(elements.rateDaysInput.value, 1, 5000, CONFIG.defaultRateDays);
  const crossCount = clampInteger(elements.crossCountInput.value, 0, 20, CONFIG.defaultCrossCount);
  const strikeRangeAll = elements.strikeRangeSelect.value === "all";
  const base1Strike = Number(elements.base1Select.value);
  const base2Strike = Number(elements.base2Select.value);
  const combinationMode = getCombinationMode();
  elements.rateDaysInput.value = String(rateDays);
  elements.crossCountInput.value = String(crossCount);
  persistSettings({
    base1: base1Strike,
    base2: base2Strike,
    lotes,
    relation,
    rateDays,
    crossCount,
    strikeRange: elements.strikeRangeSelect.value
  });
  updateBaseHeaders(base1Strike, base2Strike);
  updateHeadersForMode(combinationMode);
  updateChartTitles(base1Strike, base2Strike, lotes, relation, combinationMode);
  updateMultipleTitles(base1Strike, base2Strike, lotes, relation, combinationMode);
  syncCollapsedPanelSummaries(base1Strike, base2Strike, lotes, relation, rateDays, crossCount);
  const rows = buildRowsByDate(state.historyByDate, base1Strike, base2Strike);
  const enrichedRows = rows.map((row) => addDerivedMetrics(row, lotes, relation, rateDays, state.optionTypes.base1, state.optionTypes.base2));
  const seriesStats = buildSeriesStats(enrichedRows);
  const rowsHtml = enrichedRows.map((row) => buildRowMarkup(row, seriesStats, combinationMode)).join("");
  elements.tableBody.innerHTML = rowsHtml || `
    <tr>
      <td colspan="${combinationMode === "straddle" ? "9" : "11"}" class="placeholder">No hay datos para mostrar todavia.</td>
    </tr>
  `;
  renderCollapsedTablePreview(enrichedRows, seriesStats, combinationMode);
  for (const [fn, args] of [
    [renderCharts, [enrichedRows, combinationMode]],
    [renderMultipleView, [base1Strike, base2Strike, lotes, relation, rateDays, crossCount, combinationMode]],
    [renderSpreadChain, [strikeRangeAll]],
    [renderRatioChain, [strikeRangeAll]],
    [renderGreeksChain, [strikeRangeAll]],
    [renderGreeksSimpleChain, [strikeRangeAll]],
    [renderTasasCharts, [base1Strike, base2Strike]],
    [renderAnalizador, []]
  ]) {
    try {
      fn(...args);
    } catch (err) {
      console.error(`[renderTable] error en ${fn.name}:`, err);
    }
  }
  syncMetricVisibility(combinationMode);
  syncViewModeUi();
  syncStatus();
}

function exportTableToClipboard() {
  const table = elements.tableBody.closest("table");
  if (!table) return;

  const headers = Array.from(table.querySelectorAll("thead th"))
    .filter(th => !th.hidden)
    .map(th => th.textContent.trim());

  const dataRows = Array.from(elements.tableBody.querySelectorAll("tr")).map(tr =>
    Array.from(tr.querySelectorAll("td"))
      .filter(td => !td.hidden)
      .map(td => td.textContent.trim())
      .join("\t")
  );

  const tsv = [headers.join("\t"), ...dataRows].join("\n");

  navigator.clipboard.writeText(tsv).then(() => {
    const btn = elements.tableExportButton;
    const original = btn.innerHTML;
    btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
    setTimeout(() => { btn.innerHTML = original; }, 1500);
  });
}

function handleRelationCommit() {
  const relation = clampDecimal(elements.relationInput.value, 0, 10, CONFIG.defaultRelation);
  elements.relationInput.value = formatStoredRelation(relation);
  renderTable();
}

function updateBaseHeaders(base1Strike, base2Strike) {
  const base1Label = Number.isFinite(base1Strike) ? formatOptionLabel(state.optionTypes.base1, base1Strike, false) : "Base 1";
  const base2Label = Number.isFinite(base2Strike) ? formatOptionLabel(state.optionTypes.base2, base2Strike, false) : "Base 2";
  elements.base1Header.textContent = base1Label;
  elements.base2Header.textContent = base2Label;
  elements.veBase1Header.textContent = Number.isFinite(base1Strike)
    ? `VE ${formatOptionLabel(state.optionTypes.base1, base1Strike)}`
    : "VE Base1";
  elements.veBase2Header.textContent = Number.isFinite(base2Strike)
    ? `VE ${formatOptionLabel(state.optionTypes.base2, base2Strike)}`
    : "VE Base2";
  const rate1Text = Number.isFinite(base1Strike)
    ? `Tasa ${formatOptionLabel(state.optionTypes.base1, base1Strike)}`
    : "Tasa Base1";
  const rate2Text = Number.isFinite(base2Strike)
    ? `Tasa ${formatOptionLabel(state.optionTypes.base2, base2Strike)}`
    : "Tasa Base2";
  elements.rateBase1Header.textContent = rate1Text;
  elements.rateBase2Header.textContent = rate2Text;
  elements.newRateBase1Header.textContent = rate1Text;
  elements.newRateBase2Header.textContent = rate2Text;
}

function getCombinationMode() {
  const base1Type = state.optionTypes.base1;
  const base2Type = state.optionTypes.base2;

  if (base1Type !== base2Type) {
    return "straddle";
  }

  return base1Type === "put" ? "bear" : "bull";
}

function updateHeadersForMode(combinationMode) {
  elements.costoPrimaryHeader.textContent = combinationMode === "bear" ? "Costo Bear" : "Costo Bull";
  elements.multipleCostoPrimaryHeader.textContent = combinationMode === "bear" ? "Costo Bear" : "Costo Bull";
}

function syncMetricVisibility(combinationMode) {
  const isStraddle = combinationMode === "straddle";

  elements.costoPrimaryHeader.hidden = isStraddle;
  elements.spreadHeader.hidden = isStraddle;
  elements.costoRiHeader.hidden = isStraddle;
  elements.costoStraddleHeader.hidden = !isStraddle;
  elements.multipleCostoPrimaryHeader.hidden = isStraddle;
  elements.multipleSpreadHeader.hidden = isStraddle;
  elements.multipleCostoRiHeader.hidden = isStraddle;
  elements.multipleCostoStraddleHeader.hidden = !isStraddle;

  elements.costoPrimaryChartCard.hidden = isStraddle;
  elements.spreadChartCard.hidden = isStraddle;
  elements.costoRiChartCard.hidden = isStraddle;
  elements.costoStraddleChartCard.hidden = !isStraddle;
  elements.multipleCostoChartCard.hidden = false;
  elements.multipleRatioChartCard.hidden = false;
  elements.multipleSpreadChartCard.hidden = isStraddle;
  elements.multipleCostoRiChartCard.hidden = isStraddle;
}

function buildRowsByDate(historyByDate, base1Strike, base2Strike) {
  if (!Number.isFinite(base1Strike) || !Number.isFinite(base2Strike)) {
    return [];
  }

  const base1Key = strikeKey(base1Strike);
  const base2Key = strikeKey(base2Strike);
  const base1TypeKey = state.optionTypes.base1 === "put" ? "puts" : "calls";
  const base2TypeKey = state.optionTypes.base2 === "put" ? "puts" : "calls";

  const rows = historyByDate
    .map((entry) => ({
      fechaRaw: entry.fechaRaw,
      fecha: formatDate(entry.fechaRaw),
      ggal: entry.ggal,
      isLive: false,
      daysToOpex: getDaysToOpex(entry.fechaRaw),
      strikeBase1: base1Strike,
      lastBase1: entry[base1TypeKey]?.[base1Key],
      strikeBase2: base2Strike,
      lastBase2: entry[base2TypeKey]?.[base2Key]
    }))
    .filter((row) => {
      if (!isValidRow(row)) return false;
      if (state.selectedFechaDesde && row.fechaRaw < state.selectedFechaDesde) return false;
      return true;
    })
    .sort((left, right) => left.fechaRaw.localeCompare(right.fechaRaw));

  if (state.liveEntry && !rows.some((row) => row.fechaRaw === state.liveEntry.fechaRaw)) {
    const liveRow = {
      fechaRaw: state.liveEntry.fechaRaw,
      fecha: formatDate(state.liveEntry.fechaRaw),
      ggal: state.liveEntry.ggal,
      isLive: true,
      daysToOpex: getDaysToOpex(state.liveEntry.fechaRaw),
      strikeBase1: base1Strike,
      lastBase1: state.liveEntry[base1TypeKey]?.[base1Key],
      strikeBase2: base2Strike,
      lastBase2: state.liveEntry[base2TypeKey]?.[base2Key]
    };

    if (isValidRow(liveRow)) {
      rows.push(liveRow);
      rows.sort((left, right) => left.fechaRaw.localeCompare(right.fechaRaw));
    }
  }

  return rows;
}

function addDerivedMetrics(row, lotes, relation, rateDays, optionType1, optionType2) {
  const veBase1 = getBaseExtrinsicValue(row.strikeBase1, row.lastBase1, row.ggal, optionType1);
  const veBase2 = getBaseExtrinsicValue(row.strikeBase2, row.lastBase2, row.ggal, optionType2);
  const tasaBase1 = getAnnualizedBaseRate(row.strikeBase1, row.lastBase1, row.ggal, row.daysToOpex, rateDays, optionType1);
  const tasaBase2 = getAnnualizedBaseRate(row.strikeBase2, row.lastBase2, row.ggal, row.daysToOpex, rateDays, optionType2);
  const newTasaBase1 = getCompoundRate(row.strikeBase1, row.lastBase1, row.ggal, row.daysToOpex, rateDays, optionType1);
  const newTasaBase2 = getCompoundRate(row.strikeBase2, row.lastBase2, row.ggal, row.daysToOpex, rateDays, optionType2);
  const diferencialTasas = newTasaBase1 - newTasaBase2;
  const ratio = divide(row.lastBase1, row.lastBase2);
  const costoBull = (row.lastBase1 * lotes) - (row.lastBase2 * lotes);
  const spread = Math.abs(divide(costoBull, (row.strikeBase2 - row.strikeBase1) * lotes));
  const costoRi = (row.lastBase1 * lotes) - (row.lastBase2 * lotes * relation);
  const costoStraddle = row.lastBase1 + row.lastBase2;
  const hasZeroLeg = row.lastBase1 === 0 || row.lastBase2 === 0;

  return {
    ...row,
    hasZeroLeg,
    veBase1,
    veBase2,
    tasaBase1,
    tasaBase2,
    newTasaBase1,
    newTasaBase2,
    diferencialTasas,
    ratio,
    costoBull,
    spread,
    costoRi,
    costoStraddle
  };
}

function buildSeriesStats(rows) {
  return {
    tasaBase1: getMetricStats(rows.map((row) => row.tasaBase1)),
    tasaBase2: getMetricStats(rows.map((row) => row.tasaBase2)),
    newTasaBase1: getMetricStats(rows.map((row) => row.newTasaBase1)),
    newTasaBase2: getMetricStats(rows.map((row) => row.newTasaBase2)),
    diferencialTasas: getMetricStats(rows.map((row) => row.diferencialTasas)),
    ratio: getMetricStats(rows.map((row) => row.ratio)),
    costoBull: getMetricStats(rows.map((row) => row.costoBull)),
    spread: getMetricStats(rows.map((row) => row.spread)),
    costoRi: getMetricStats(rows.map((row) => row.costoRi)),
    costoStraddle: getMetricStats(rows.map((row) => row.costoStraddle))
  };
}

function percentileOf(val, arr) {
  if (!arr || !arr.length || !Number.isFinite(val)) return null;
  const below = arr.filter(v => v <= val).length;
  return (below / arr.length) * 100;
}

function getMetricStats(values) {
  const finiteValues = values.filter((value) => Number.isFinite(value));

  if (!finiteValues.length) {
    return { min: NaN, max: NaN, mean: NaN, median: NaN, nearestToMedian: NaN };
  }

  const mean = finiteValues.reduce((sum, value) => sum + value, 0) / finiteValues.length;
  const sortedValues = [...finiteValues].sort((left, right) => left - right);
  const middleIndex = Math.floor(sortedValues.length / 2);
  const median = sortedValues.length % 2 === 0
    ? (sortedValues[middleIndex - 1] + sortedValues[middleIndex]) / 2
    : sortedValues[middleIndex];
  const nearestToMedian = finiteValues.reduce((closest, value) => {
    if (!Number.isFinite(closest)) {
      return value;
    }

    const currentDistance = Math.abs(value - median);
    const closestDistance = Math.abs(closest - median);
    return currentDistance < closestDistance ? value : closest;
  }, NaN);

  return {
    min: Math.min(...finiteValues),
    max: Math.max(...finiteValues),
    mean,
    median,
    nearestToMedian
  };
}

function buildRowMarkup(row, seriesStats, combinationMode) {
  const dateTdAttrs = !row.isLive ? ` class="fecha-desde-clickable" data-fecha-raw="${escapeHtml(row.fechaRaw)}" title="Doble click para filtrar desde esta fecha"` : "";
  const sharedCells = `
    <td${dateTdAttrs}>${renderDateCell(row)}</td>
    <td>${formatGroupedNumber(row.ggal, 2)}</td>
    <td>${formatNumber(row.lastBase1, 2)}</td>
    <td>${formatNumber(row.lastBase2, 2)}</td>
    <td>${formatNumber(row.veBase1, 2)}</td>
    <td>${formatNumber(row.veBase2, 2)}</td>
    <td hidden>${renderMetricCell(formatPercent(row.tasaBase1), row.tasaBase1, seriesStats.tasaBase1)}</td>
    <td hidden>${renderMetricCell(formatPercent(row.tasaBase2), row.tasaBase2, seriesStats.tasaBase2)}</td>
    <td>${renderMetricCell(formatPercent(row.newTasaBase1), row.newTasaBase1, seriesStats.newTasaBase1)}</td>
    <td>${renderMetricCell(formatPercent(row.newTasaBase2), row.newTasaBase2, seriesStats.newTasaBase2)}</td>
    <td>${renderMetricCell(formatPercent(row.diferencialTasas), row.diferencialTasas, seriesStats.diferencialTasas)}</td>
    <td>${renderMetricCell(formatNumber(row.ratio, 3), row.ratio, seriesStats.ratio)}</td>
  `;

  const metricCells = combinationMode === "straddle"
    ? `<td>${renderMetricCell(formatGroupedCurrency(row.costoStraddle), row.costoStraddle, seriesStats.costoStraddle)}</td>`
    : `
      <td>${renderMetricCell(formatGroupedCurrency(row.costoBull), row.costoBull, seriesStats.costoBull)}</td>
      <td>${renderMetricCell(formatPercent(row.spread), row.spread, seriesStats.spread)}</td>
      <td>${renderMetricCell(formatGroupedCurrency(row.costoRi), row.costoRi, seriesStats.costoRi)}</td>
    `;

  return `
    <tr class="${row.isLive ? "live-row" : ""}">
      ${sharedCells}
      ${metricCells}
    </tr>
  `;
}

function renderDateCell(row) {
  if (!row.isLive) {
    return escapeHtml(row.fecha);
  }

  return `
    <span class="live-date">
      <span class="live-badge">Live</span>
      <span>${escapeHtml(row.fecha)}</span>
    </span>
  `;
}

function renderMetricCell(label, value, stats) {
  const dot = renderMetricDot(value, stats);

  return `
    <div class="metric-cell">
      ${dot}
      <span>${label}</span>
    </div>
  `;
}

function renderMetricDot(value, stats) {
  const kind = getMetricExtreme(value, stats);

  if (!kind) {
    return "";
  }

  const color = kind === "min"
    ? "var(--dot-min)"
    : kind === "max"
      ? "var(--dot-max)"
      : "var(--dot-mid)";
  return `<span class="metric-dot" style="background:${color};"></span>`;
}

function getMetricExtreme(value, stats) {
  if (!Number.isFinite(value) || !Number.isFinite(stats.min) || !Number.isFinite(stats.max)) {
    return "";
  }

  const epsilon = 0.0000001;
  const matchesMin = Math.abs(value - stats.min) < epsilon;
  const matchesMax = Math.abs(value - stats.max) < epsilon;
  const matchesMean = Number.isFinite(stats.nearestToMedian) && Math.abs(value - stats.nearestToMedian) < epsilon;

  if (matchesMin) {
    return "min";
  }

  if (matchesMax) {
    return "max";
  }

  if (matchesMean) {
    return "mean";
  }

  return "";
}

function applyStoredSettings() {
  const storedSettings = readStoredSettings();
  state.viewMode = ["chart", "multiple", "chain", "ratio", "tasas", "griegas", "analizador", "livechart"].includes(storedSettings.viewMode)
    ? storedSettings.viewMode
    : "table";
  state.selectedFechaDesde = storedSettings.fechaDesde ?? null;
  state.autoRefreshEnabled = typeof storedSettings.autoRefreshEnabled === "boolean"
    ? storedSettings.autoRefreshEnabled
    : CONFIG.defaultAutoRefreshEnabled;
  state.autoRefreshSeconds = Number.isFinite(storedSettings.autoRefreshSeconds)
    ? clampInteger(storedSettings.autoRefreshSeconds, 5, 10, CONFIG.defaultAutoRefreshSeconds)
    : CONFIG.defaultAutoRefreshSeconds;
  state.panels.configCollapsed = storedSettings.configCollapsed === true;
  state.panels.statusCollapsed = storedSettings.statusCollapsed === true;
  state.panels.legendCollapsed = storedSettings.legendCollapsed === true;
  state.panels.tableCollapsed = storedSettings.tableCollapsed === true;
  state.panels.ratesChartCollapsed = storedSettings.ratesChartCollapsed === true;
  state.panels.rateDiffChartCollapsed = storedSettings.rateDiffChartCollapsed === true;
  state.panels.ratioChartCollapsed = storedSettings.ratioChartCollapsed === true;
  state.panels.costoPrimaryChartCollapsed = storedSettings.costoPrimaryChartCollapsed === true;
  state.panels.spreadChartCollapsed = storedSettings.spreadChartCollapsed === true;
  state.panels.costoRiChartCollapsed = storedSettings.costoRiChartCollapsed === true;
  state.panels.costoStraddleChartCollapsed = storedSettings.costoStraddleChartCollapsed === true;
  state.panels.multipleTableCollapsed = storedSettings.multipleTableCollapsed === true;
  state.panels.multipleRatioChartCollapsed = storedSettings.multipleRatioChartCollapsed === true;
  state.panels.multipleCostoChartCollapsed = storedSettings.multipleCostoChartCollapsed === true;
  state.panels.multipleSpreadChartCollapsed = storedSettings.multipleSpreadChartCollapsed === true;
  state.panels.multipleCostoRiChartCollapsed = storedSettings.multipleCostoRiChartCollapsed === true;
  state.panels.tasasCrossCollapsed = storedSettings.tasasCrossCollapsed === true;
  state.panels.tasasVenCollapsed = storedSettings.tasasVenCollapsed === true;
  state.panels.tasasVrpCollapsed = storedSettings.tasasVrpCollapsed === true;
  state.panels.tasasRankCollapsed = storedSettings.tasasRankCollapsed === true;
  state.panels.tasasThetaCollapsed = storedSettings.tasasThetaCollapsed === true;
  state.panels.tasasSkewCollapsed = storedSettings.tasasSkewCollapsed === true;
  state.panels.tasasTemporalCollapsed = storedSettings.tasasTemporalCollapsed === true;
  state.panels.tasasPrimaCollapsed = storedSettings.tasasPrimaCollapsed === true;
  state.panels.parametrosCollapsed = storedSettings.parametrosCollapsed === true;
  state.panels.griegasTableCollapsed = storedSettings.griegasTableCollapsed === true;
  state.panels.griegasSimpleTableCollapsed = storedSettings.griegasSimpleTableCollapsed === true;
  state.panels.griegasPriceChartCollapsed = storedSettings.griegasPriceChartCollapsed === true;
  state.panels.griegasIVChartCollapsed = storedSettings.griegasIVChartCollapsed === true;
  state.panels.griegasDeltaChartCollapsed = storedSettings.griegasDeltaChartCollapsed === true;
  state.panels.griegasGammaChartCollapsed = storedSettings.griegasGammaChartCollapsed === true;
  state.panels.griegasVegaChartCollapsed = storedSettings.griegasVegaChartCollapsed === true;
  state.panels.griegasThetaChartCollapsed = storedSettings.griegasThetaChartCollapsed === true;
  state.panels.analizadorCallsCollapsed = storedSettings.analizadorCallsCollapsed === true;
  state.panels.analizadorPutsCollapsed = storedSettings.analizadorPutsCollapsed === true;
  state.panels.analizadorFigurasCollapsed = storedSettings.analizadorFigurasCollapsed === true;
  state.panels.analizadorRecoCollapsed = storedSettings.analizadorRecoCollapsed === true;
  state.griegasOptionType = (storedSettings.griegasOptionType === "put") ? "put" : "call";
  state.griegasCruzar = storedSettings.griegasCruzar === true;
  state.griegasOptionType2 = (storedSettings.griegasOptionType2 === "put") ? "put" : "call";
  state.griegasSelectedStrike = Number.isFinite(storedSettings.griegasSelectedStrike) && storedSettings.griegasSelectedStrike > 0 ? storedSettings.griegasSelectedStrike : null;
  state.griegasSelectedStrike2 = Number.isFinite(storedSettings.griegasSelectedStrike2) && storedSettings.griegasSelectedStrike2 > 0 ? storedSettings.griegasSelectedStrike2 : null;
  elements.griegasCruzarCheck.checked = state.griegasCruzar;
  updateOptionTypeButton(elements.griegasBase2TypeButton, state.griegasOptionType2);
  elements.analizadorFilterBarata.checked = storedSettings.analizadorFilterBarata !== false;
  elements.analizadorFilterCara.checked = storedSettings.analizadorFilterCara !== false;
  elements.analizadorFilterNeutral.checked = storedSettings.analizadorFilterNeutral !== false;
  elements.analizadorFilterSinHistorial.checked = storedSettings.analizadorFilterSinHistorial !== false;
  const distFig = storedSettings.distanciaFiguras;
  elements.distanciaFigurasSelect.value = [1, 2, 3, 4].includes(distFig) ? String(distFig) : "1";
  state.panels.showStatus = storedSettings.showStatus !== false;
  state.panels.showConfig = storedSettings.showConfig !== false;
  state.panels.showParametros = storedSettings.showParametros !== false;
  state.panels.showLegend = storedSettings.showLegend !== false;
  state.optionTypes.base1 = storedSettings.base1Type === "put" ? "put" : "call";
  state.optionTypes.base2 = storedSettings.base2Type === "put" ? "put" : "call";
  state.liveConnection = getSafeLiveConnection(storedSettings.liveConnection);
  elements.lotesInput.value = Number.isFinite(storedSettings.lotes)
    ? String(storedSettings.lotes)
    : String(CONFIG.defaultLotes);
  elements.relationInput.value = Number.isFinite(storedSettings.relation)
    ? formatStoredRelation(storedSettings.relation)
    : formatStoredRelation(CONFIG.defaultRelation);
  elements.rateDaysInput.value = Number.isFinite(storedSettings.rateDays)
    ? String(clampInteger(storedSettings.rateDays, 1, 5000, CONFIG.defaultRateDays))
    : String(CONFIG.defaultRateDays);
  elements.crossCountInput.value = Number.isFinite(storedSettings.crossCount)
    ? String(clampInteger(storedSettings.crossCount, 0, 20, CONFIG.defaultCrossCount))
    : String(CONFIG.defaultCrossCount);
  elements.strikeRangeSelect.value = (storedSettings.strikeRange === "all" || storedSettings.strikeRange === "near")
    ? storedSettings.strikeRange
    : CONFIG.defaultStrikeRange;
  elements.tasaRInput.value = (Number.isFinite(storedSettings.tasaR) && storedSettings.tasaR >= 0)
    ? String(storedSettings.tasaR)
    : "0";
  elements.autoRefreshCheckbox.checked = state.autoRefreshEnabled;
  elements.autoRefreshSecondsSelect.value = String(state.autoRefreshSeconds);
  elements.liveConnectionSelect.value = state.liveConnection;
  updateAutoRefreshUi();
  syncOptionTypeUi();
  syncPanelUi();
  syncPanelCards();
  scheduleAutoRefresh();
}

function applyStoredPanelStates() {
  const storedSettings = readStoredSettings();
  state.panels.configCollapsed = storedSettings.configCollapsed === true;
  state.panels.statusCollapsed = storedSettings.statusCollapsed === true;
  state.panels.legendCollapsed = storedSettings.legendCollapsed === true;
  state.panels.tableCollapsed = storedSettings.tableCollapsed === true;
  state.panels.ratesChartCollapsed = storedSettings.ratesChartCollapsed === true;
  state.panels.rateDiffChartCollapsed = storedSettings.rateDiffChartCollapsed === true;
  state.panels.ratioChartCollapsed = storedSettings.ratioChartCollapsed === true;
  state.panels.costoPrimaryChartCollapsed = storedSettings.costoPrimaryChartCollapsed === true;
  state.panels.spreadChartCollapsed = storedSettings.spreadChartCollapsed === true;
  state.panels.costoRiChartCollapsed = storedSettings.costoRiChartCollapsed === true;
  state.panels.costoStraddleChartCollapsed = storedSettings.costoStraddleChartCollapsed === true;
  state.panels.multipleTableCollapsed = storedSettings.multipleTableCollapsed === true;
  state.panels.multipleRatioChartCollapsed = storedSettings.multipleRatioChartCollapsed === true;
  state.panels.multipleCostoChartCollapsed = storedSettings.multipleCostoChartCollapsed === true;
  state.panels.multipleSpreadChartCollapsed = storedSettings.multipleSpreadChartCollapsed === true;
  state.panels.multipleCostoRiChartCollapsed = storedSettings.multipleCostoRiChartCollapsed === true;
  state.panels.tasasCrossCollapsed = storedSettings.tasasCrossCollapsed === true;
  state.panels.tasasVenCollapsed = storedSettings.tasasVenCollapsed === true;
  state.panels.tasasVrpCollapsed = storedSettings.tasasVrpCollapsed === true;
  state.panels.tasasRankCollapsed = storedSettings.tasasRankCollapsed === true;
  state.panels.tasasThetaCollapsed = storedSettings.tasasThetaCollapsed === true;
  state.panels.tasasSkewCollapsed = storedSettings.tasasSkewCollapsed === true;
  state.panels.tasasTemporalCollapsed = storedSettings.tasasTemporalCollapsed === true;
  state.panels.parametrosCollapsed = storedSettings.parametrosCollapsed === true;
  state.panels.griegasTableCollapsed = storedSettings.griegasTableCollapsed === true;
  state.panels.griegasSimpleTableCollapsed = storedSettings.griegasSimpleTableCollapsed === true;
  state.panels.griegasPriceChartCollapsed = storedSettings.griegasPriceChartCollapsed === true;
  state.panels.griegasIVChartCollapsed = storedSettings.griegasIVChartCollapsed === true;
  state.panels.griegasDeltaChartCollapsed = storedSettings.griegasDeltaChartCollapsed === true;
  state.panels.griegasGammaChartCollapsed = storedSettings.griegasGammaChartCollapsed === true;
  state.panels.griegasVegaChartCollapsed = storedSettings.griegasVegaChartCollapsed === true;
  state.panels.griegasThetaChartCollapsed = storedSettings.griegasThetaChartCollapsed === true;
  state.panels.analizadorCallsCollapsed = storedSettings.analizadorCallsCollapsed === true;
  state.panels.analizadorPutsCollapsed = storedSettings.analizadorPutsCollapsed === true;
  state.panels.analizadorFigurasCollapsed = storedSettings.analizadorFigurasCollapsed === true;
  state.panels.analizadorRecoCollapsed = storedSettings.analizadorRecoCollapsed === true;
  state.panels.liveChartCollapsed = storedSettings.liveChartCollapsed === true;
  state.panels.showStatus = storedSettings.showStatus !== false;
  state.panels.showConfig = storedSettings.showConfig !== false;
  state.panels.showParametros = storedSettings.showParametros !== false;
  state.panels.showLegend = storedSettings.showLegend !== false;
  syncPanelUi();
  syncPanelCards();
}

function syncPanelCards() {
  elements.statusCard.hidden = !state.panels.showStatus;
  elements.configCard.hidden = !state.panels.showConfig;
  elements.parametrosCard.hidden = !state.panels.showParametros;
  elements.legendCard.hidden = !state.panels.showLegend;
}

function getComputedDefaults() {
  const latestEntry = state.historyByDate
    .slice()
    .sort((left, right) => left.fechaRaw.localeCompare(right.fechaRaw))
    .at(-1);

  const latestGgal = latestEntry?.ggal;
  const sortedStrikes = state.availableStrikes.slice().sort((left, right) => left - right);

  if (!sortedStrikes.length) {
    return { base1: NaN, base2: NaN };
  }

  let base1Index = 0;

  if (Number.isFinite(latestGgal)) {
    base1Index = sortedStrikes.reduce((closestIndex, strike, index) => {
      const currentDistance = Math.abs(strike - latestGgal);
      const closestDistance = Math.abs(sortedStrikes[closestIndex] - latestGgal);
      return currentDistance < closestDistance ? index : closestIndex;
    }, 0);
  }

  const base2Index = Math.min(sortedStrikes.length - 1, base1Index + 2);

  return {
    base1: sortedStrikes[base1Index],
    base2: sortedStrikes[base2Index]
  };
}

function getLatestHistoricalGgal() {
  const latestEntry = state.historyByDate
    .slice()
    .sort((left, right) => left.fechaRaw.localeCompare(right.fechaRaw))
    .at(-1);

  return latestEntry?.ggal;
}

function readStoredSettings() {
  try {
    const rawValue = window.localStorage.getItem(CONFIG.storageKey);

    if (!rawValue) {
      return {};
    }

    const parsed = JSON.parse(rawValue);
    return {
      base1: Number(parsed.base1),
      base2: Number(parsed.base2),
      lotes: Number(parsed.lotes),
      relation: Number(parsed.relation),
      rateDays: Number(parsed.rateDays),
      crossCount: Number(parsed.crossCount),
      strikeRange: parsed.strikeRange,
      viewMode: parsed.viewMode,
      autoRefreshEnabled: parsed.autoRefreshEnabled,
      autoRefreshSeconds: Number(parsed.autoRefreshSeconds),
      liveConnection: parsed.liveConnection,
      base1Type: parsed.base1Type,
      base2Type: parsed.base2Type,
      configCollapsed: parsed.configCollapsed,
      statusCollapsed: parsed.statusCollapsed,
      legendCollapsed: parsed.legendCollapsed,
      tableCollapsed: parsed.tableCollapsed,
      ratesChartCollapsed: parsed.ratesChartCollapsed,
      rateDiffChartCollapsed: parsed.rateDiffChartCollapsed,
      ratioChartCollapsed: parsed.ratioChartCollapsed,
      costoPrimaryChartCollapsed: parsed.costoPrimaryChartCollapsed,
      spreadChartCollapsed: parsed.spreadChartCollapsed,
      costoRiChartCollapsed: parsed.costoRiChartCollapsed,
      costoStraddleChartCollapsed: parsed.costoStraddleChartCollapsed,
      multipleTableCollapsed: parsed.multipleTableCollapsed,
      multipleRatioChartCollapsed: parsed.multipleRatioChartCollapsed,
      multipleCostoChartCollapsed: parsed.multipleCostoChartCollapsed,
      multipleSpreadChartCollapsed: parsed.multipleSpreadChartCollapsed,
      multipleCostoRiChartCollapsed: parsed.multipleCostoRiChartCollapsed,
      tasasCrossCollapsed: parsed.tasasCrossCollapsed,
      tasasVenCollapsed: parsed.tasasVenCollapsed,
      tasasVrpCollapsed: parsed.tasasVrpCollapsed,
      tasasRankCollapsed: parsed.tasasRankCollapsed,
      tasasThetaCollapsed: parsed.tasasThetaCollapsed,
      tasasSkewCollapsed: parsed.tasasSkewCollapsed,
      tasasTemporalCollapsed: parsed.tasasTemporalCollapsed,
      tasasPrimaCollapsed: parsed.tasasPrimaCollapsed,
      fechaDesde: parsed.fechaDesde ?? null,
      tasaR: Number(parsed.tasaR),
      parametrosCollapsed: parsed.parametrosCollapsed,
      griegasTableCollapsed: parsed.griegasTableCollapsed,
      griegasSimpleTableCollapsed: parsed.griegasSimpleTableCollapsed,
      griegasPriceChartCollapsed: parsed.griegasPriceChartCollapsed,
      griegasIVChartCollapsed: parsed.griegasIVChartCollapsed,
      griegasDeltaChartCollapsed: parsed.griegasDeltaChartCollapsed,
      griegasGammaChartCollapsed: parsed.griegasGammaChartCollapsed,
      griegasVegaChartCollapsed: parsed.griegasVegaChartCollapsed,
      griegasThetaChartCollapsed: parsed.griegasThetaChartCollapsed,
      analizadorCallsCollapsed: parsed.analizadorCallsCollapsed,
      analizadorPutsCollapsed: parsed.analizadorPutsCollapsed,
      analizadorFigurasCollapsed: parsed.analizadorFigurasCollapsed,
      analizadorRecoCollapsed: parsed.analizadorRecoCollapsed,
      liveChartCollapsed: parsed.liveChartCollapsed,
      analizadorFilterBarata: parsed.analizadorFilterBarata,
      analizadorFilterCara: parsed.analizadorFilterCara,
      analizadorFilterNeutral: parsed.analizadorFilterNeutral,
      analizadorFilterSinHistorial: parsed.analizadorFilterSinHistorial,
      distanciaFiguras: Number(parsed.distanciaFiguras),
      griegasOptionType: parsed.griegasOptionType,
      griegasCruzar: parsed.griegasCruzar === true,
      griegasOptionType2: parsed.griegasOptionType2,
      griegasSelectedStrike: Number.isFinite(Number(parsed.griegasSelectedStrike)) && Number(parsed.griegasSelectedStrike) > 0 ? Number(parsed.griegasSelectedStrike) : null,
      griegasSelectedStrike2: Number.isFinite(Number(parsed.griegasSelectedStrike2)) && Number(parsed.griegasSelectedStrike2) > 0 ? Number(parsed.griegasSelectedStrike2) : null,
      showStatus: parsed.showStatus !== false,
      showConfig: parsed.showConfig !== false,
      showParametros: parsed.showParametros !== false,
      showLegend: parsed.showLegend !== false
    };
  } catch (error) {
    console.warn("No se pudo leer localStorage", error);
    return {};
  }
}

function persistSettings(settings) {
  try {
    window.localStorage.setItem(CONFIG.storageKey, JSON.stringify({
      ...settings,
      viewMode: state.viewMode,
      autoRefreshEnabled: state.autoRefreshEnabled,
      autoRefreshSeconds: state.autoRefreshSeconds,
      liveConnection: state.liveConnection,
      base1Type: state.optionTypes.base1,
      base2Type: state.optionTypes.base2,
      configCollapsed: state.panels.configCollapsed,
      statusCollapsed: state.panels.statusCollapsed,
      legendCollapsed: state.panels.legendCollapsed,
      tableCollapsed: state.panels.tableCollapsed,
      ratesChartCollapsed: state.panels.ratesChartCollapsed,
      rateDiffChartCollapsed: state.panels.rateDiffChartCollapsed,
      ratioChartCollapsed: state.panels.ratioChartCollapsed,
      costoPrimaryChartCollapsed: state.panels.costoPrimaryChartCollapsed,
      spreadChartCollapsed: state.panels.spreadChartCollapsed,
      costoRiChartCollapsed: state.panels.costoRiChartCollapsed,
      costoStraddleChartCollapsed: state.panels.costoStraddleChartCollapsed,
      multipleTableCollapsed: state.panels.multipleTableCollapsed,
      multipleRatioChartCollapsed: state.panels.multipleRatioChartCollapsed,
      multipleCostoChartCollapsed: state.panels.multipleCostoChartCollapsed,
      multipleSpreadChartCollapsed: state.panels.multipleSpreadChartCollapsed,
      multipleCostoRiChartCollapsed: state.panels.multipleCostoRiChartCollapsed,
      tasasCrossCollapsed: state.panels.tasasCrossCollapsed,
      tasasVenCollapsed: state.panels.tasasVenCollapsed,
      tasasVrpCollapsed: state.panels.tasasVrpCollapsed,
      tasasRankCollapsed: state.panels.tasasRankCollapsed,
      tasasThetaCollapsed: state.panels.tasasThetaCollapsed,
      tasasSkewCollapsed: state.panels.tasasSkewCollapsed,
      tasasTemporalCollapsed: state.panels.tasasTemporalCollapsed,
      tasasPrimaCollapsed: state.panels.tasasPrimaCollapsed,
      fechaDesde: state.selectedFechaDesde ?? null,
      tasaR: parseFloat(elements.tasaRInput.value) || 0,
      parametrosCollapsed: state.panels.parametrosCollapsed,
      griegasTableCollapsed: state.panels.griegasTableCollapsed,
      griegasSimpleTableCollapsed: state.panels.griegasSimpleTableCollapsed,
      griegasPriceChartCollapsed: state.panels.griegasPriceChartCollapsed,
      griegasIVChartCollapsed: state.panels.griegasIVChartCollapsed,
      griegasDeltaChartCollapsed: state.panels.griegasDeltaChartCollapsed,
      griegasGammaChartCollapsed: state.panels.griegasGammaChartCollapsed,
      griegasVegaChartCollapsed: state.panels.griegasVegaChartCollapsed,
      griegasThetaChartCollapsed: state.panels.griegasThetaChartCollapsed,
      analizadorCallsCollapsed: state.panels.analizadorCallsCollapsed,
      analizadorPutsCollapsed: state.panels.analizadorPutsCollapsed,
      analizadorFigurasCollapsed: state.panels.analizadorFigurasCollapsed,
      analizadorRecoCollapsed: state.panels.analizadorRecoCollapsed,
      liveChartCollapsed: state.panels.liveChartCollapsed,
      analizadorFilterBarata: elements.analizadorFilterBarata.checked,
      analizadorFilterCara: elements.analizadorFilterCara.checked,
      analizadorFilterNeutral: elements.analizadorFilterNeutral.checked,
      analizadorFilterSinHistorial: elements.analizadorFilterSinHistorial.checked,
      distanciaFiguras: Number(elements.distanciaFigurasSelect.value),
      griegasOptionType: state.griegasOptionType,
      griegasCruzar: state.griegasCruzar,
      griegasOptionType2: state.griegasOptionType2,
      griegasSelectedStrike: state.griegasSelectedStrike,
      griegasSelectedStrike2: state.griegasSelectedStrike2,
      showStatus: state.panels.showStatus,
      showConfig: state.panels.showConfig,
      showParametros: state.panels.showParametros,
      showLegend: state.panels.showLegend
    }));
  } catch (error) {
    console.warn("No se pudo guardar localStorage", error);
  }
}

function setViewMode(mode) {
  state.viewMode = ["chart", "multiple", "chain", "ratio", "tasas", "griegas", "analizador", "livechart"].includes(mode) ? mode : "table";
  syncViewModeUi();
  if (state.viewMode === "livechart") void loadIntradayData();
  persistSettings({
    base1: Number(elements.base1Select.value),
    base2: Number(elements.base2Select.value),
    lotes: clampInteger(elements.lotesInput.value, 1, 500, CONFIG.defaultLotes),
    relation: clampDecimal(elements.relationInput.value, 0, 10, CONFIG.defaultRelation),
    rateDays: clampInteger(elements.rateDaysInput.value, 1, 5000, CONFIG.defaultRateDays),
    crossCount: clampInteger(elements.crossCountInput.value, 0, 20, CONFIG.defaultCrossCount),
    strikeRange: elements.strikeRangeSelect.value
  });
}

function setOptionType(baseNumber, optionType) {
  if (baseNumber === 1) {
    state.optionTypes.base1 = optionType === "put" ? "put" : "call";
  } else {
    state.optionTypes.base2 = optionType === "put" ? "put" : "call";
  }

  syncOptionTypeUi();
  renderTable();
}

function swapBases() {
  const base1Value = elements.base1Select.value;
  const base2Value = elements.base2Select.value;
  const base1Type = state.optionTypes.base1;
  const base2Type = state.optionTypes.base2;

  elements.base1Select.value = base2Value;
  elements.base2Select.value = base1Value;
  state.optionTypes.base1 = base2Type;
  state.optionTypes.base2 = base1Type;

  syncOptionTypeUi();
  renderTable();
}

function toggleOptionType(baseNumber) {
  const currentType = baseNumber === 1 ? state.optionTypes.base1 : state.optionTypes.base2;
  setOptionType(baseNumber, currentType === "call" ? "put" : "call");
}

function syncOptionTypeUi() {
  updateOptionTypeButton(elements.base1TypeButton, state.optionTypes.base1);
  updateOptionTypeButton(elements.base2TypeButton, state.optionTypes.base2);
  updateOptionTypeButton(elements.griegasTypeButton, state.griegasOptionType);
}

function syncGriegasCruzarUi() {
  const on = state.griegasCruzar;
  elements.griegasSwapField.hidden  = !on;
  elements.griegasBase2Field.hidden = !on;
}

function updateOptionTypeButton(button, optionType) {
  const normalizedType = optionType === "put" ? "put" : "call";
  button.textContent = normalizedType === "put" ? "Put" : "Call";
  button.classList.toggle("is-call", normalizedType === "call");
  button.classList.toggle("is-put", normalizedType === "put");
}

function handleAutoRefreshSettingsChange() {
  state.autoRefreshEnabled = elements.autoRefreshCheckbox.checked;
  state.autoRefreshSeconds = clampInteger(elements.autoRefreshSecondsSelect.value, 5, 10, CONFIG.defaultAutoRefreshSeconds);
  elements.autoRefreshSecondsSelect.value = String(state.autoRefreshSeconds);
  updateAutoRefreshUi();
  scheduleAutoRefresh();
  persistSettings({
    base1: Number(elements.base1Select.value),
    base2: Number(elements.base2Select.value),
    lotes: clampInteger(elements.lotesInput.value, 1, 500, CONFIG.defaultLotes),
    relation: clampDecimal(elements.relationInput.value, 0, 10, CONFIG.defaultRelation),
    rateDays: clampInteger(elements.rateDaysInput.value, 1, 5000, CONFIG.defaultRateDays),
    crossCount: clampInteger(elements.crossCountInput.value, 0, 20, CONFIG.defaultCrossCount),
    strikeRange: elements.strikeRangeSelect.value
  });
  syncStatus();
}

function handleLiveConnectionChange() {
  state.liveConnection = getSafeLiveConnection(elements.liveConnectionSelect.value);
  elements.liveConnectionSelect.value = state.liveConnection;
  persistSettings({
    base1: Number(elements.base1Select.value),
    base2: Number(elements.base2Select.value),
    lotes: clampInteger(elements.lotesInput.value, 1, 500, CONFIG.defaultLotes),
    relation: clampDecimal(elements.relationInput.value, 0, 10, CONFIG.defaultRelation),
    rateDays: clampInteger(elements.rateDaysInput.value, 1, 5000, CONFIG.defaultRateDays),
    crossCount: clampInteger(elements.crossCountInput.value, 0, 20, CONFIG.defaultCrossCount),
    strikeRange: elements.strikeRangeSelect.value
  });
  void loadLiveData();
}

function getSafeLiveConnection(value) {
  return CONFIG.allowedLiveConnections.includes(value)
    ? value
    : CONFIG.defaultLiveConnection;
}

function getLiveUrl() {
  return `${CONFIG.liveUrlBase}&sheet=${encodeURIComponent(state.liveConnection)}`;
}

function updateAutoRefreshUi() {
  elements.autoRefreshSecondsSelect.disabled = !state.autoRefreshEnabled;
}

function togglePanel(panelKey) {
  state.panels[panelKey] = !state.panels[panelKey];
  syncPanelUi();
  persistSettings({
    base1: Number(elements.base1Select.value),
    base2: Number(elements.base2Select.value),
    lotes: clampInteger(elements.lotesInput.value, 1, 500, CONFIG.defaultLotes),
    relation: clampDecimal(elements.relationInput.value, 0, 10, CONFIG.defaultRelation),
    rateDays: clampInteger(elements.rateDaysInput.value, 1, 5000, CONFIG.defaultRateDays),
    crossCount: clampInteger(elements.crossCountInput.value, 0, 20, CONFIG.defaultCrossCount),
    strikeRange: elements.strikeRangeSelect.value
  });
}

function syncPanelUi() {
  syncSinglePanel(elements.configCollapseButton, elements.configPanelBody, state.panels.configCollapsed);
  syncSinglePanel(elements.parametrosCollapseButton, elements.parametrosPanelBody, state.panels.parametrosCollapsed);
  syncSinglePanel(elements.statusCollapseButton, elements.statusPanelBody, state.panels.statusCollapsed);
  syncSinglePanel(elements.legendCollapseButton, elements.legendPanelBody, state.panels.legendCollapsed);
  syncSinglePanel(elements.tableCollapseButton, elements.tablePanelBody, state.panels.tableCollapsed);
  syncSinglePanel(elements.ratesChartCollapseButton, elements.ratesChartPanelBody, state.panels.ratesChartCollapsed);
  syncSinglePanel(elements.rateDiffChartCollapseButton, elements.rateDiffChartPanelBody, state.panels.rateDiffChartCollapsed);
  syncSinglePanel(elements.ratioChartCollapseButton, elements.ratioChartPanelBody, state.panels.ratioChartCollapsed);
  syncSinglePanel(elements.costoPrimaryChartCollapseButton, elements.costoPrimaryChartPanelBody, state.panels.costoPrimaryChartCollapsed);
  syncSinglePanel(elements.spreadChartCollapseButton, elements.spreadChartPanelBody, state.panels.spreadChartCollapsed);
  syncSinglePanel(elements.costoRiChartCollapseButton, elements.costoRiChartPanelBody, state.panels.costoRiChartCollapsed);
  syncSinglePanel(elements.costoStraddleChartCollapseButton, elements.costoStraddleChartPanelBody, state.panels.costoStraddleChartCollapsed);
  syncSinglePanel(elements.multipleTableCollapseButton, elements.multipleTablePanelBody, state.panels.multipleTableCollapsed);
  syncSinglePanel(elements.multipleRatioChartCollapseButton, elements.multipleRatioChartPanelBody, state.panels.multipleRatioChartCollapsed);
  syncSinglePanel(elements.multipleCostoChartCollapseButton, elements.multipleCostoChartPanelBody, state.panels.multipleCostoChartCollapsed);
  syncSinglePanel(elements.multipleSpreadChartCollapseButton, elements.multipleSpreadChartPanelBody, state.panels.multipleSpreadChartCollapsed);
  syncSinglePanel(elements.multipleCostoRiChartCollapseButton, elements.multipleCostoRiChartPanelBody, state.panels.multipleCostoRiChartCollapsed);
  syncSinglePanel(elements.tasasCrossCollapseButton, elements.tasasCrossChartPanelBody, state.panels.tasasCrossCollapsed);
  syncSinglePanel(elements.tasasVenCollapseButton, elements.tasasVenChartPanelBody, state.panels.tasasVenCollapsed);
  syncSinglePanel(elements.tasasVrpCollapseButton, elements.tasasVrpChartPanelBody, state.panels.tasasVrpCollapsed);
  syncSinglePanel(elements.tasasRankCollapseButton, elements.tasasRankChartPanelBody, state.panels.tasasRankCollapsed);
  syncSinglePanel(elements.tasasThetaCollapseButton, elements.tasasThetaChartPanelBody, state.panels.tasasThetaCollapsed);
  syncSinglePanel(elements.tasasSkewCollapseButton, elements.tasasSkewChartPanelBody, state.panels.tasasSkewCollapsed);
  syncSinglePanel(elements.tasasTemporalCollapseButton, elements.tasasTemporalChartPanelBody, state.panels.tasasTemporalCollapsed);
  syncSinglePanel(elements.tasasPrimaCollapseButton, elements.tasasPrimaChartPanelBody, state.panels.tasasPrimaCollapsed);
  syncSinglePanel(elements.griegasTableCollapseButton, elements.griegasTablePanelBody, state.panels.griegasTableCollapsed);
  syncSinglePanel(elements.griegasSimpleTableCollapseButton, elements.griegasSimpleTablePanelBody, state.panels.griegasSimpleTableCollapsed);
  syncSinglePanel(elements.griegasPriceChartCollapseButton, elements.griegasPriceChartPanelBody, state.panels.griegasPriceChartCollapsed);
  syncSinglePanel(elements.griegasIVChartCollapseButton, elements.griegasIVChartPanelBody, state.panels.griegasIVChartCollapsed);
  syncSinglePanel(elements.griegasDeltaChartCollapseButton, elements.griegasDeltaChartPanelBody, state.panels.griegasDeltaChartCollapsed);
  syncSinglePanel(elements.griegasGammaChartCollapseButton, elements.griegasGammaChartPanelBody, state.panels.griegasGammaChartCollapsed);
  syncSinglePanel(elements.griegasVegaChartCollapseButton, elements.griegasVegaChartPanelBody, state.panels.griegasVegaChartCollapsed);
  syncSinglePanel(elements.griegasThetaChartCollapseButton, elements.griegasThetaChartPanelBody, state.panels.griegasThetaChartCollapsed);
  syncSinglePanel(elements.analizadorCallsCollapseButton, elements.analizadorCallsPanelBody, state.panels.analizadorCallsCollapsed);
  syncSinglePanel(elements.analizadorPutsCollapseButton, elements.analizadorPutsPanelBody, state.panels.analizadorPutsCollapsed);
  syncSinglePanel(elements.analizadorFigurasCollapseButton, elements.analizadorFigurasPanelBody, state.panels.analizadorFigurasCollapsed);
  syncSinglePanel(elements.analizadorRecoCollapseButton, elements.analizadorRecoPanelBody, state.panels.analizadorRecoCollapsed);
  syncSinglePanel(elements.liveChartCollapseButton, elements.liveChartPanelBody, state.panels.liveChartCollapsed);
}

function syncSinglePanel(button, body, collapsed) {
  button.setAttribute("aria-expanded", String(!collapsed));
  body.hidden = collapsed;
  button.closest("section")?.classList.toggle("is-collapsed", collapsed);

  if (body === elements.statusPanelBody) {
    elements.statusCollapsedSummary.hidden = !collapsed;
  }

  if (body === elements.parametrosPanelBody) {
    elements.parametrosCollapsedSummary.hidden = !collapsed;
  }

  if (body === elements.legendPanelBody) {
    elements.legendCollapsedSummary.hidden = !collapsed;
  }

  if (body === elements.tablePanelBody) {
    elements.tableCollapsedPreview.hidden = !collapsed;
  }
}

function renderCollapsedTablePreview(rows, seriesStats, combinationMode) {
  const liveRows = rows.filter((row) => row.isLive);
  const latestLiveRow = liveRows.at(-1) ?? rows.at(-1);

  if (!latestLiveRow) {
    elements.tableCollapsedPreview.innerHTML = `
      <div class="table-collapsed-empty">No hay registro live para mostrar.</div>
    `;
    return;
  }

  elements.tableCollapsedPreview.innerHTML = `
    <div class="table-wrap table-wrap-collapsed">
      <table class="collapsed-preview-table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>GGAL</th>
            <th>${escapeHtml(elements.base1Header.textContent || "Base 1")}</th>
            <th>${escapeHtml(elements.base2Header.textContent || "Base 2")}</th>
            <th>${escapeHtml(elements.veBase1Header.textContent || "VE Base1")}</th>
            <th>${escapeHtml(elements.veBase2Header.textContent || "VE Base2")}</th>
            <th hidden>${escapeHtml(elements.rateBase1Header.textContent || "Tasa Base1")}</th>
            <th hidden>${escapeHtml(elements.rateBase2Header.textContent || "Tasa Base2")}</th>
            <th>${escapeHtml(elements.newRateBase1Header.textContent || "Tasa Base1")}</th>
            <th>${escapeHtml(elements.newRateBase2Header.textContent || "Tasa Base2")}</th>
            <th>Diferencial</th>
            <th>Ratio</th>
            ${combinationMode === "straddle"
              ? `<th>${escapeHtml(elements.costoStraddleHeader.textContent || "Costo Straddle")}</th>`
              : `
                <th>${escapeHtml(elements.costoPrimaryHeader.textContent || "Costo Bull")}</th>
                <th>${escapeHtml(elements.spreadHeader.textContent || "Spread")}</th>
                <th>${escapeHtml(elements.costoRiHeader.textContent || "Costo RC/RI")}</th>
              `}
          </tr>
        </thead>
        <tbody>
          ${buildRowMarkup(latestLiveRow, seriesStats, combinationMode)}
        </tbody>
      </table>
    </div>
  `;
}

function scheduleAutoRefresh() {
  if (state.autoRefreshTimerId) {
    window.clearTimeout(state.autoRefreshTimerId);
    state.autoRefreshTimerId = null;
  }

  if (state.countdownTimerId) {
    window.clearInterval(state.countdownTimerId);
    state.countdownTimerId = null;
  }

  if (!state.autoRefreshEnabled) {
    state.nextRefreshAt = null;
    syncStatus();
    return;
  }

  function scheduleNext() {
    if (!state.autoRefreshEnabled) return;
    state.nextRefreshAt = new Date(Date.now() + (state.autoRefreshSeconds * 1000));
    syncStatus();
    state.autoRefreshTimerId = window.setTimeout(async () => {
      await loadLiveData();
      if (state.viewMode === "livechart") void loadIntradayData();
      scheduleNext();
    }, state.autoRefreshSeconds * 1000);
  }

  scheduleNext();

  state.countdownTimerId = window.setInterval(() => {
    syncStatus();
  }, 1000);
}

function syncViewModeUi() {
  const isTable = state.viewMode === "table";
  const isChart = state.viewMode === "chart";
  const isMultiple = state.viewMode === "multiple";
  const isChain = state.viewMode === "chain";
  const isRatio = state.viewMode === "ratio";
  const isTasas = state.viewMode === "tasas";
  const isGreigas = state.viewMode === "griegas";
  const isAnalizador = state.viewMode === "analizador";
  const isLiveChart = state.viewMode === "livechart";
  elements.tableModeButton.classList.toggle("is-active", isTable);
  elements.chartModeButton.classList.toggle("is-active", isChart);
  elements.multipleModeButton.classList.toggle("is-active", isMultiple);
  elements.chainModeButton.classList.toggle("is-active", isChain);
  elements.ratioModeButton.classList.toggle("is-active", isRatio);
  elements.tasasModeButton.classList.toggle("is-active", isTasas);
  elements.griegasModeButton.classList.toggle("is-active", isGreigas);
  elements.analizadorModeButton.classList.toggle("is-active", isAnalizador);
  elements.liveChartModeButton.classList.toggle("is-active", isLiveChart);
  elements.tableModeButton.setAttribute("aria-selected", String(isTable));
  elements.chartModeButton.setAttribute("aria-selected", String(isChart));
  elements.multipleModeButton.setAttribute("aria-selected", String(isMultiple));
  elements.chainModeButton.setAttribute("aria-selected", String(isChain));
  elements.ratioModeButton.setAttribute("aria-selected", String(isRatio));
  elements.tasasModeButton.setAttribute("aria-selected", String(isTasas));
  elements.griegasModeButton.setAttribute("aria-selected", String(isGreigas));
  elements.analizadorModeButton.setAttribute("aria-selected", String(isAnalizador));
  elements.liveChartModeButton.setAttribute("aria-selected", String(isLiveChart));
  elements.tableSection.hidden = !isTable;
  elements.chartsSection.hidden = !isChart;
  elements.multipleSection.hidden = !isMultiple;
  elements.chainSection.hidden = !isChain;
  elements.ratioSection.hidden = !isRatio;
  elements.tasasSection.hidden = !isTasas;
  elements.griegasSection.hidden = !isGreigas;
  elements.analizadorSection.hidden = !isAnalizador;
  elements.liveChartSection.hidden = !isLiveChart;
  elements.tableSection.classList.toggle("is-hidden-view", !isTable);
  elements.chartsSection.classList.toggle("is-hidden-view", !isChart);
  elements.multipleSection.classList.toggle("is-hidden-view", !isMultiple);
  elements.chainSection.classList.toggle("is-hidden-view", !isChain);
  elements.ratioSection.classList.toggle("is-hidden-view", !isRatio);
  elements.tasasSection.classList.toggle("is-hidden-view", !isTasas);
  elements.griegasSection.classList.toggle("is-hidden-view", !isGreigas);
  elements.analizadorSection.classList.toggle("is-hidden-view", !isAnalizador);
  elements.liveChartSection.classList.toggle("is-hidden-view", !isLiveChart);
  const isChainLike = isChain || isRatio || isGreigas || isAnalizador || isLiveChart;
  elements.strikeRangeField.hidden = !(isChain || isRatio || isGreigas);
  elements.fechaDesdeField.hidden = isChain || isRatio || isAnalizador || isLiveChart;
  elements.base1Field.hidden = isChainLike;
  elements.swapField.hidden = isChainLike;
  elements.base2Field.hidden = isChainLike;
  elements.lotesField.hidden = isChainLike || isTasas;
  elements.relationField.hidden = isChainLike || isTasas;
  elements.rateDaysField.hidden = isChainLike || isTasas;
  elements.crossCountField.hidden = !isMultiple;
  elements.griegasTypeField.hidden = !isGreigas;
  elements.griegasSwapField.hidden  = !isGreigas || !state.griegasCruzar;
  elements.griegasBase2Field.hidden = !isGreigas || !state.griegasCruzar;
  elements.tasaRField.hidden = !isGreigas && !isAnalizador;
  elements.ggalOverrideField.hidden = !isGreigas && !isAnalizador;
  elements.dteField.hidden = !isGreigas && !isAnalizador;
  elements.analizadorFiltersField.hidden = !isAnalizador;
  elements.distanciaFigurasField.hidden = !isAnalizador;
  document.getElementById("legendDefault").hidden = isChain || isRatio || isTasas || isGreigas || isAnalizador || isLiveChart;
  document.getElementById("legendSpread").hidden  = !isChain;
  document.getElementById("legendRatio").hidden   = !isRatio;
  document.getElementById("legendGreeks").hidden  = !isGreigas;
  if (isChain) {
    elements.legendCollapsedSummary.innerHTML = `<span class="summary-dots">
      <span class="summary-dot-item"><span class="chain-badge-green legend-badge-sample"></span><span>&lt;33%</span></span>
      <span class="summary-dot-item"><span class="chain-badge-yellow legend-badge-sample"></span><span>33&ndash;66%</span></span>
      <span class="summary-dot-item"><span class="chain-badge-red legend-badge-sample"></span><span>&gt;66%</span></span>
    </span>`;
  } else if (isRatio) {
    elements.legendCollapsedSummary.innerHTML = `<span class="summary-dots">
      <span class="summary-dot-item"><span class="chain-badge-green legend-badge-sample"></span><span>&lt;1.5x</span></span>
      <span class="summary-dot-item"><span class="chain-badge-yellow legend-badge-sample"></span><span>1.5&ndash;2.2x</span></span>
      <span class="summary-dot-item"><span class="chain-badge-red legend-badge-sample"></span><span>&gt;2.2x</span></span>
    </span>`;
  } else if (isGreigas) {
    elements.legendCollapsedSummary.innerHTML = `<span class="summary-dots">
      <span class="summary-dot-item"><span>&Delta;</span><span>Delta</span></span>
      <span class="summary-dot-item"><span>&Gamma;</span><span>Gamma</span></span>
      <span class="summary-dot-item"><span>&nu;</span><span>Vega</span></span>
      <span class="summary-dot-item"><span>&Theta;</span><span>Theta</span></span>
    </span>`;
  } else if (isAnalizador) {
    elements.legendCollapsedSummary.innerHTML = `<span class="summary-dots">
      <span class="summary-dot-item"><span class="signal-badge signal-buy">■</span><span>Barata &lt;30%</span></span>
      <span class="summary-dot-item"><span class="signal-badge signal-sell">■</span><span>Cara &gt;70%</span></span>
      <span class="summary-dot-item"><span class="signal-badge signal-neutral">■</span><span>Neutral</span></span>
    </span>`;
  } else if (isLiveChart) {
    elements.legendCollapsedSummary.innerHTML = `<span class="summary-dots"><span class="summary-dot-item"><span>Cotizaciones intradiarias GGAL</span></span></span>`;
  } else {
    elements.legendCollapsedSummary.innerHTML = `
      <span class="summary-dots">
        <span class="summary-dot-item"><span class="metric-dot legend-dot legend-dot-max"></span><span>Maximo</span></span>
        <span class="summary-dot-item"><span class="metric-dot legend-dot legend-dot-min"></span><span>Minimo</span></span>
        <span class="summary-dot-item"><span class="metric-dot legend-dot legend-dot-mid"></span><span>Cercano mediana</span></span>
        <span class="summary-dot-item"><span class="metric-dot legend-dot legend-dot-live"></span><span>Live</span></span>
        <span class="summary-dot-item"><span class="metric-dot legend-dot legend-dot-last"></span><span>Ultimo</span></span>
        <span class="summary-dot-item"><span class="legend-mean-line"></span><span>Mediana serie</span></span>
      </span>
    `;
  }
  syncParametrosSummary();
}

function updateChartTitles(base1Strike, base2Strike, lotes, relation, combinationMode) {
  const base1Label = Number.isFinite(base1Strike) ? formatOptionLabel(state.optionTypes.base1, base1Strike) : "Base1";
  const base2Label = Number.isFinite(base2Strike) ? formatOptionLabel(state.optionTypes.base2, base2Strike) : "Base2";
  const relationFactor = lotes * relation;
  const lotesLabel = Number.isFinite(lotes) ? Math.round(lotes) : 0;
  const relationLabel = Number.isFinite(relationFactor) ? formatCompactNumber(relationFactor, 2) : "0";
  const primaryCostLabel = combinationMode === "bear" ? "Costo Bear" : "Costo Bull";

  elements.ratesChartTitle.textContent = `Tasas ${base1Label} y ${base2Label}`;
  elements.rateDiffChartTitle.textContent = `Dif. Tasas ${base2Label} - ${base1Label}`;
  elements.ratioChartTitle.textContent = `Ratio ${base1Label}/${base2Label}`;
  elements.costoBullChartTitle.textContent = `${primaryCostLabel} ${base1Label}/${base2Label}`;
  elements.spreadChartTitle.textContent = `Spread % ${base1Label}/${base2Label}`;
  elements.costoRiChartTitle.textContent = `Costo RC/RI ${base1Label}/${base2Label} (-${lotesLabel}*${relationLabel})`;
  elements.costoStraddleChartTitle.textContent = `Costo Straddle ${base1Label}/${base2Label}`;
}

function updateMultipleTitles(base1Strike, base2Strike, lotes, relation, combinationMode) {
  const base1Label = Number.isFinite(base1Strike) ? formatOptionLabel(state.optionTypes.base1, base1Strike) : "Base1";
  const base2Label = Number.isFinite(base2Strike) ? formatOptionLabel(state.optionTypes.base2, base2Strike) : "Base2";
  const pairLabel = `${base1Label}/${base2Label}`;
  const relationFactor = lotes * relation;
  const lotesLabel = Number.isFinite(lotes) ? Math.round(lotes) : 0;
  const relationLabel = Number.isFinite(relationFactor) ? formatCompactNumber(relationFactor, 2) : "0";
  const primaryCostLabel = combinationMode === "straddle"
    ? "Costo Straddle"
    : combinationMode === "bear"
      ? "Costo Bear"
      : "Costo Bull";

  elements.multipleRatioChartTitle.textContent = `Ratio multiples ${pairLabel}`;
  elements.multipleCostoChartTitle.textContent = `${primaryCostLabel} multiples ${pairLabel}`;
  elements.multipleSpreadChartTitle.textContent = `Spread % multiples ${pairLabel}`;
  elements.multipleCostoRiChartTitle.textContent = `Costo RC/RI multiples ${pairLabel} (-${lotesLabel}*${relationLabel})`;
}

function renderMultipleView(base1Strike, base2Strike, lotes, relation, rateDays, crossCount, combinationMode) {
  const series = buildMultipleSeries(base1Strike, base2Strike, lotes, relation, rateDays, crossCount);
  state.multiSeries = series;
  syncMultipleSeriesExpandedState(series);

  const rowsHtml = series.map((seriesEntry) => buildMultipleSeriesGroupMarkup(seriesEntry, combinationMode)).join("");

  elements.multipleTableBody.innerHTML = rowsHtml || `
    <tr>
      <td colspan="${combinationMode === "straddle" ? "7" : "9"}" class="placeholder">No hay cruces suficientes para mostrar en modo multiple.</td>
    </tr>
  `;

  renderMultipleCharts(series, combinationMode);
}

function buildMultipleSeries(base1Strike, base2Strike, lotes, relation, rateDays, crossCount) {
  if (!Number.isFinite(base1Strike) || !Number.isFinite(base2Strike)) {
    return [];
  }

  const sortedStrikes = state.availableStrikes.slice().sort((left, right) => left - right);
  const base1Index = sortedStrikes.indexOf(base1Strike);
  const base2Index = sortedStrikes.indexOf(base2Strike);

  if (base1Index === -1 || base2Index === -1) {
    return [];
  }

  const backwardCount = Math.floor(crossCount / 2);
  const forwardCount = Math.ceil(crossCount / 2);
  const offsets = [];

  for (let offset = backwardCount; offset >= 1; offset -= 1) {
    offsets.push(-offset);
  }

  offsets.push(0);

  for (let offset = 1; offset <= forwardCount; offset += 1) {
    offsets.push(offset);
  }

  return offsets
    .map((offset) => {
      const strike1 = sortedStrikes[base1Index + offset];
      const strike2 = sortedStrikes[base2Index + offset];

      if (!Number.isFinite(strike1) || !Number.isFinite(strike2)) {
        return null;
      }

      const rows = buildRowsByDate(state.historyByDate, strike1, strike2)
        .map((row) => addDerivedMetrics(row, lotes, relation, rateDays, state.optionTypes.base1, state.optionTypes.base2));

      if (!rows.length) {
        return null;
      }

      return {
        key: `${strike1}-${strike2}`,
        offset,
        base1Strike: strike1,
        base2Strike: strike2,
        label: formatMultipleSeriesLabel(offset, strike1, strike2),
        rows
      };
    })
    .filter(Boolean);
}

function formatMultipleSeriesLabel(offset, base1Strike, base2Strike) {
  const pairLabel = `${formatOptionLabel(state.optionTypes.base1, base1Strike, false)}/${formatOptionLabel(state.optionTypes.base2, base2Strike, false)}`;

  if (offset === 0) {
    return `Serie Base ${pairLabel}`;
  }

  return offset < 0
    ? `Serie${offset}: ${pairLabel}`
    : `Serie+${offset}: ${pairLabel}`;
}

function buildMultipleRowMarkup(seriesEntry, row, seriesStats, combinationMode) {
  const sharedCells = `
    <td>${renderDateCell(row)}</td>
    <td>${formatGroupedNumber(row.ggal, 2)}</td>
    <td>${formatNumber(row.lastBase1, 2)}</td>
    <td>${formatNumber(row.lastBase2, 2)}</td>
    <td>${renderMetricCell(formatNumber(row.ratio, 3), row.ratio, seriesStats.ratio)}</td>
  `;

  const metricCells = combinationMode === "straddle"
    ? `<td>${renderMetricCell(formatGroupedCurrency(row.costoStraddle), row.costoStraddle, seriesStats.costoStraddle)}</td>`
    : `
      <td>${renderMetricCell(formatGroupedCurrency(row.costoBull), row.costoBull, seriesStats.costoBull)}</td>
      <td>${renderMetricCell(formatPercent(row.spread), row.spread, seriesStats.spread)}</td>
      <td>${renderMetricCell(formatGroupedCurrency(row.costoRi), row.costoRi, seriesStats.costoRi)}</td>
    `;

  return `${sharedCells}${metricCells}`;
}

function buildMultipleSeriesGroupMarkup(seriesEntry, combinationMode) {
  const orderedRows = seriesEntry.rows.slice().sort((left, right) => left.fechaRaw.localeCompare(right.fechaRaw));
  const stats = buildSeriesStats(orderedRows);
  const latestRow = orderedRows.at(-1);
  const isExpanded = state.multiSeriesExpanded[seriesEntry.key] === true;
  const summaryCells = buildMultipleRowMarkup(seriesEntry, latestRow, stats, combinationMode);
  const detailRows = isExpanded
    ? orderedRows
      .slice(0, -1)
      .map((row) => buildMultipleDetailRowMarkup(seriesEntry, row, stats, combinationMode))
      .join("")
    : "";
  const summaryRow = `
    <tr class="multiple-summary-row ${latestRow.isLive ? "live-row" : ""}">
      <td>
        <button
          type="button"
          class="series-toggle-button"
          data-series-key="${escapeHtml(seriesEntry.key)}"
          aria-expanded="${String(isExpanded)}"
        >
          <span class="series-toggle-symbol">${isExpanded ? "-" : "+"}</span>
          <span>${escapeHtml(seriesEntry.label)}</span>
        </button>
      </td>
      ${summaryCells}
    </tr>
  `;

  return isExpanded
    ? `${detailRows}${summaryRow}`
    : summaryRow;
}

function buildMultipleDetailRowMarkup(seriesEntry, row, seriesStats, combinationMode) {
  return `
    <tr class="multiple-detail-row ${row.isLive ? "live-row" : ""}">
      <td class="series-detail-label">${escapeHtml(seriesEntry.label)}</td>
      ${buildMultipleRowMarkup(seriesEntry, row, seriesStats, combinationMode)}
    </tr>
  `;
}

function syncMultipleSeriesExpandedState(series) {
  const nextExpandedState = {};

  series.forEach((seriesEntry) => {
    nextExpandedState[seriesEntry.key] = state.multiSeriesExpanded[seriesEntry.key] === true;
  });

  state.multiSeriesExpanded = nextExpandedState;
}

function handleMultipleTableClick(event) {
  const toggleButton = event.target.closest(".series-toggle-button");

  if (!toggleButton) {
    return;
  }

  const seriesKey = toggleButton.dataset.seriesKey;

  if (!seriesKey) {
    return;
  }

  state.multiSeriesExpanded[seriesKey] = !(state.multiSeriesExpanded[seriesKey] === true);
  renderTable();
}

function renderMultipleCharts(series, combinationMode) {
  renderAggregateLineChart("multipleRatio", elements.multipleRatioChart, series, {
    title: elements.multipleRatioChartTitle.textContent,
    valueKey: "ratio",
    labelFormatter: (value) => formatNumber(value, 3),
    yTickFormatter: (value) => formatNumber(value, 3)
  });

  const primaryMetricKey = combinationMode === "straddle" ? "costoStraddle" : "costoBull";
  renderAggregateLineChart("multipleCosto", elements.multipleCostoChart, series, {
    title: elements.multipleCostoChartTitle.textContent,
    valueKey: primaryMetricKey,
    labelFormatter: (value) => formatGroupedCurrency(value),
    yTickFormatter: (value) => formatGroupedNumber(value, 2)
  });

  renderAggregateLineChart("multipleSpread", elements.multipleSpreadChart, series, {
    title: elements.multipleSpreadChartTitle.textContent,
    valueKey: "spread",
    labelFormatter: (value) => formatPercent(value),
    yTickFormatter: (value) => formatPercent(value),
    skip: combinationMode === "straddle"
  });

  renderAggregateLineChart("multipleCostoRi", elements.multipleCostoRiChart, series, {
    title: elements.multipleCostoRiChartTitle.textContent,
    valueKey: "costoRi",
    labelFormatter: (value) => formatGroupedCurrency(value),
    yTickFormatter: (value) => formatGroupedNumber(value, 2),
    skip: combinationMode === "straddle"
  });
}

function renderCharts(rows, combinationMode) {
  renderDualLineChart("rates", elements.ratesChart, rows, {
    title: elements.ratesChartTitle.textContent,
    yTickFormatter: (value) => formatPercent(value),
    labelFormatter: (value) => formatPercent(value),
    series: [
      {
        key: "newTasaBase1",
        title: elements.newRateBase1Header.textContent,
        color: "#4cb3ff",
        valueAccessor: (row) => row.newTasaBase1
      },
      {
        key: "newTasaBase2",
        title: elements.newRateBase2Header.textContent,
        color: "#ff9f43",
        valueAccessor: (row) => row.newTasaBase2
      }
    ]
  });

  renderLineChart("rateDiff", elements.rateDiffChart, rows, {
    title: elements.rateDiffChartTitle.textContent,
    color: "#ff6b8a",
    valueAccessor: (row) => row.diferencialTasas,
    labelFormatter: (value) => formatPercent(value),
    yTickFormatter: (value) => formatPercent(value)
  });

  renderLineChart("ratio", elements.ratioChart, rows, {
    title: elements.ratioChartTitle.textContent,
    color: "#f0c24b",
    valueAccessor: (row) => row.ratio,
    labelFormatter: (value) => formatNumber(value, 3),
    yTickFormatter: (value) => formatNumber(value, 3)
  });

  renderLineChart("costoBull", elements.costoBullChart, rows, {
    title: elements.costoBullChartTitle.textContent,
    color: "#4cb3ff",
    valueAccessor: (row) => row.costoBull,
    labelFormatter: (value) => formatGroupedCurrency(value),
    yTickFormatter: (value) => formatGroupedNumber(value, 2)
  });

  renderLineChart("spread", elements.spreadChart, rows, {
    title: elements.spreadChartTitle.textContent,
    color: "#19c37d",
    valueAccessor: (row) => row.spread,
    labelFormatter: (value) => formatPercent(value),
    yTickFormatter: (value) => formatPercent(value)
  });

  renderLineChart("costoRi", elements.costoRiChart, rows, {
    title: elements.costoRiChartTitle.textContent,
    color: "#b388ff",
    valueAccessor: (row) => row.costoRi,
    labelFormatter: (value) => formatGroupedCurrency(value),
    yTickFormatter: (value) => formatGroupedNumber(value, 2)
  });

  renderLineChart("costoStraddle", elements.costoStraddleChart, rows, {
    title: elements.costoStraddleChartTitle.textContent,
    color: "#ff8a4c",
    valueAccessor: (row) => row.costoStraddle,
    labelFormatter: (value) => formatGroupedCurrency(value),
    yTickFormatter: (value) => formatGroupedNumber(value, 2)
  });

  if (combinationMode !== "straddle") {
    destroyChart("costoStraddle");
  }

  if (combinationMode === "straddle") {
    destroyChart("costoBull");
    destroyChart("spread");
    destroyChart("costoRi");
  }
}

function renderLineChart(chartKey, canvas, rows, config) {
  const allPoints = rows.map((row) => ({
    label: formatChartDate(row.fecha),
    value: row.hasZeroLeg ? NaN : config.valueAccessor(row),
    isLive: row.isLive
  }));

  const finitePoints = allPoints.filter((point) => Number.isFinite(point.value));

  if (!finitePoints.length) {
    destroyChart(chartKey);
    return;
  }

  destroyChart(chartKey);

  const stats = getMetricStats(finitePoints.map((point) => point.value));
  const specialIndices = {
    min: allPoints.findIndex((point) => isClose(point.value, stats.min)),
    max: allPoints.findIndex((point) => isClose(point.value, stats.max)),
    mean: allPoints.findIndex((point) => isClose(point.value, stats.nearestToMedian))
  };
  const liveIndex = allPoints.findIndex((point) => point.isLive);
  const lastSessionIndex = liveIndex === -1
    ? getLastFiniteIndex(allPoints.map((p) => p.value), -1)
    : -1;
  const nanIndexSet = new Set(
    allPoints.reduce((acc, p, i) => { if (!Number.isFinite(p.value)) acc.push(i); return acc; }, [])
  );

  state.charts[chartKey] = new Chart(canvas, {
    type: "line",
    data: {
      labels: allPoints.map((point) => point.label),
      datasets: [
        {
          label: `${config.title} mediana`,
          data: allPoints.map(() => stats.median),
          borderColor: "rgba(255, 255, 255, 0.75)",
          borderWidth: 1.5,
          borderDash: [6, 6],
          pointRadius: 0,
          pointHoverRadius: 0,
          pointHitRadius: 7,
          fill: false,
          tension: 0,
          order: 0
        },
        {
          label: config.title,
          data: allPoints.map((point) => point.value),
          borderColor: config.color,
          backgroundColor: withAlphaFromHex(config.color, 0.18),
          borderWidth: 2,
          segment: {
            borderDash: (context) => {
              if (nanIndexSet.has(context.p0DataIndex) || nanIndexSet.has(context.p1DataIndex)) return [4, 4];
              return getLiveSegmentBorderDash(context, liveIndex);
            }
          },
          tension: 0.28,
          fill: false,
          pointRadius: (context) => getChartPointRadius(context.dataIndex, specialIndices, liveIndex, lastSessionIndex),
          pointHoverRadius: (context) => Math.max(5, getChartPointRadius(context.dataIndex, specialIndices, liveIndex, lastSessionIndex) + 1),
          pointBorderWidth: (context) => isHighlightedPoint(context.dataIndex, specialIndices, liveIndex, lastSessionIndex) ? 2 : 0,
          pointBorderColor: "#d8e6ff",
          pointBackgroundColor: (context) => getChartPointColor(context.dataIndex, specialIndices, liveIndex, lastSessionIndex),
          spanGaps: true,
          order: 1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "nearest",
        intersect: false
      },
      layout: {
        padding: {
          left: 10,
          right: 22,
          top: 10
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          displayColors: false,
          backgroundColor: "#111c29",
          borderColor: "rgba(116, 150, 189, 0.22)",
          borderWidth: 1,
          titleColor: "#eaf2ff",
          bodyColor: "#c7d7ef",
          callbacks: {
            label: (context) => context.datasetIndex === 0
              ? `Mediana: ${config.labelFormatter(context.parsed.y)}`
              : config.labelFormatter(context.parsed.y)
          }
        }
      },
      animation: false,
      scales: {
        x: {
          offset: true,
          ticks: {
            color: "#8ea7c6",
            autoSkip: false,
            maxRotation: 45,
            minRotation: 45
          },
          grid: {
            color: "rgba(116, 150, 189, 0.08)"
          },
          border: {
            color: "rgba(116, 150, 189, 0.18)"
          }
        },
        y: {
          grace: "10%",
          ticks: {
            color: "#8ea7c6",
            callback: (_, index, ticks) => {
              const tick = ticks[index];
              return config.yTickFormatter(Number(tick.value));
            }
          },
          grid: {
            color: "rgba(116, 150, 189, 0.12)"
          },
          border: {
            color: "rgba(116, 150, 189, 0.18)"
          }
        }
      }
    },
    plugins: [createPointLabelPlugin(chartKey, allPoints, specialIndices, config, liveIndex, lastSessionIndex)]
  });
}

function renderDualLineChart(chartKey, canvas, rows, config) {
  const labels = rows.map((row) => formatChartDate(row.fecha));
  const liveIndex = rows.findIndex((row) => row.isLive);
  const lastSessionIndex = liveIndex === -1 && rows.length ? rows.length - 1 : -1;
  const seriesEntries = config.series.map((series) => {
    const values = rows.map((row) => series.valueAccessor(row));
    const stats = getMetricStats(values);
    const specialIndices = {
      min: values.findIndex((value) => isClose(value, stats.min)),
      max: values.findIndex((value) => isClose(value, stats.max)),
      mean: values.findIndex((value) => isClose(value, stats.nearestToMedian))
    };

    return {
      ...series,
      values,
      stats,
      specialIndices
    };
  });

  if (!seriesEntries.some((series) => series.values.some((value) => Number.isFinite(value)))) {
    destroyChart(chartKey);
    return;
  }

  destroyChart(chartKey);

  const datasets = [];

  seriesEntries.forEach((series, index) => {
    datasets.push({
      label: `${series.title} mediana`,
      data: series.values.map(() => series.stats.median),
      borderColor: withAlphaFromHex(series.color, 0.6),
      borderWidth: 1.25,
      borderDash: [6, 6],
      pointRadius: 0,
      pointHoverRadius: 0,
      pointHitRadius: 7,
      fill: false,
      tension: 0,
      spanGaps: true,
      order: index * 2
    });

    datasets.push({
      label: series.title,
      data: series.values,
      borderColor: series.color,
      backgroundColor: withAlphaFromHex(series.color, 0.18),
      borderWidth: 2,
      segment: {
        borderDash: (context) => getLiveSegmentBorderDash(context, liveIndex)
      },
      tension: 0.28,
      fill: false,
      pointRadius: (context) => getChartPointRadius(context.dataIndex, series.specialIndices, liveIndex, lastSessionIndex),
      pointHoverRadius: (context) => Math.max(5, getChartPointRadius(context.dataIndex, series.specialIndices, liveIndex, lastSessionIndex) + 1),
      pointBorderWidth: (context) => isHighlightedPoint(context.dataIndex, series.specialIndices, liveIndex, lastSessionIndex) ? 2 : 0,
      pointBorderColor: "#d8e6ff",
      pointBackgroundColor: (context) => getChartPointColor(context.dataIndex, series.specialIndices, liveIndex, lastSessionIndex),
      spanGaps: true,
      order: (index * 2) + 1
    });
  });

  state.charts[chartKey] = new Chart(canvas, {
    type: "line",
    data: {
      labels,
      datasets
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "nearest",
        intersect: false
      },
      layout: {
        padding: {
          left: 10,
          right: 22,
          top: 10
        }
      },
      plugins: {
        legend: {
          display: true,
          labels: {
            color: "#c7d7ef",
            filter: (item) => !item.text.includes(" mediana")
          }
        },
        tooltip: {
          displayColors: true,
          backgroundColor: "#111c29",
          borderColor: "rgba(116, 150, 189, 0.22)",
          borderWidth: 1,
          titleColor: "#eaf2ff",
          bodyColor: "#c7d7ef",
          callbacks: {
            label: (context) => {
              const isMedian = context.dataset.label.includes(" mediana");
              const cleanLabel = context.dataset.label.replace(" mediana", "");
              return isMedian
                ? `${cleanLabel} mediana: ${config.labelFormatter(context.parsed.y)}`
                : `${cleanLabel}: ${config.labelFormatter(context.parsed.y)}`;
            }
          }
        }
      },
      animation: false,
      scales: {
        x: {
          offset: true,
          ticks: {
            color: "#8ea7c6",
            autoSkip: false,
            maxRotation: 45,
            minRotation: 45
          },
          grid: {
            color: "rgba(116, 150, 189, 0.08)"
          },
          border: {
            color: "rgba(116, 150, 189, 0.18)"
          }
        },
        y: {
          grace: "10%",
          ticks: {
            color: "#8ea7c6",
            callback: (_, index, ticks) => {
              const tick = ticks[index];
              return config.yTickFormatter(Number(tick.value));
            }
          },
          grid: {
            color: "rgba(116, 150, 189, 0.12)"
          },
          border: {
            color: "rgba(116, 150, 189, 0.18)"
          }
        }
      }
    },
    plugins: [createDualPointLabelPlugin(chartKey, rows, seriesEntries, config, liveIndex, lastSessionIndex)]
  });
}

function renderAggregateLineChart(chartKey, canvas, seriesList, config) {
  if (config.skip) {
    destroyChart(chartKey);
    return;
  }

  const labels = collectSeriesLabels(seriesList);

  if (!labels.length || !seriesList.length) {
    destroyChart(chartKey);
    return;
  }

  const palette = ["#4cb3ff", "#ff9f43", "#19c37d", "#b388ff", "#f0c24b", "#ff6b8a", "#67e8f9", "#f97316"];
  const datasets = [];
  const pluginSeries = [];

  seriesList.forEach((seriesEntry, index) => {
    const pointMap = new Map(seriesEntry.rows.map((row) => [formatChartDate(row.fecha), row]));
    const values = labels.map((label) => {
      const row = pointMap.get(label);
      if (!row) return NaN;
      if (row.hasZeroLeg) return NaN;
      return row[config.valueKey];
    });
    const stats = getMetricStats(values);
    const specialIndices = {
      min: values.findIndex((value) => isClose(value, stats.min)),
      max: values.findIndex((value) => isClose(value, stats.max)),
      mean: values.findIndex((value) => isClose(value, stats.nearestToMedian))
    };
    const liveIndex = labels.findIndex((label) => pointMap.get(label)?.isLive);
    const lastFiniteIndex = getLastFiniteIndex(values, liveIndex);
    const color = palette[index % palette.length];
    const nanSet = new Set(
      values.reduce((acc, v, i) => { if (!Number.isFinite(v)) acc.push(i); return acc; }, [])
    );

    datasets.push({
      label: `${seriesEntry.label} mediana`,
      data: values.map((value) => Number.isFinite(value) ? stats.median : NaN),
      borderColor: withAlphaFromHex(color, 0.6),
      borderWidth: 1.25,
      borderDash: [6, 6],
      pointRadius: 0,
      pointHoverRadius: 0,
      pointHitRadius: 7,
      fill: false,
      tension: 0,
      spanGaps: true,
      order: index * 2
    });

    datasets.push({
      label: seriesEntry.label,
      data: values,
      borderColor: color,
      backgroundColor: withAlphaFromHex(color, 0.18),
      borderWidth: 2,
      segment: {
        borderDash: (context) => {
          if (nanSet.has(context.p0DataIndex) || nanSet.has(context.p1DataIndex)) return [4, 4];
          return getLiveSegmentBorderDash(context, liveIndex);
        }
      },
      tension: 0.28,
      fill: false,
      pointRadius: (context) => getChartPointRadius(context.dataIndex, specialIndices, liveIndex, lastFiniteIndex),
      pointHoverRadius: (context) => Math.max(5, getChartPointRadius(context.dataIndex, specialIndices, liveIndex, lastFiniteIndex) + 1),
      pointBorderWidth: (context) => isHighlightedPoint(context.dataIndex, specialIndices, liveIndex, lastFiniteIndex) ? 2 : 0,
      pointBorderColor: "#d8e6ff",
      pointBackgroundColor: (context) => getChartPointColor(context.dataIndex, specialIndices, liveIndex, lastFiniteIndex),
      spanGaps: true,
      order: (index * 2) + 1
    });

    pluginSeries.push({
      values,
      specialIndices,
      liveIndex,
      lastFiniteIndex
    });
  });

  if (!datasets.some((dataset) => dataset.data.some((value) => Number.isFinite(value)))) {
    destroyChart(chartKey);
    return;
  }

  captureChartVisibilityState(chartKey);
  applyChartVisibilityState(chartKey, datasets);
  destroyChart(chartKey);

  state.charts[chartKey] = new Chart(canvas, {
    type: "line",
    data: {
      labels,
      datasets
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "nearest",
        intersect: false
      },
      layout: {
        padding: {
          left: 10,
          right: 22,
          top: 10
        }
      },
      plugins: {
        legend: {
          display: true,
          onClick: handlePersistentLegendClick,
          labels: {
            color: "#c7d7ef",
            filter: (item) => !item.text.includes(" mediana")
          }
        },
        tooltip: {
          displayColors: true,
          backgroundColor: "#111c29",
          borderColor: "rgba(116, 150, 189, 0.22)",
          borderWidth: 1,
          titleColor: "#eaf2ff",
          bodyColor: "#c7d7ef",
          callbacks: {
            label: (context) => {
              const isMedian = context.dataset.label.includes(" mediana");
              const cleanLabel = context.dataset.label.replace(" mediana", "");
              return isMedian
                ? `${cleanLabel} mediana: ${config.labelFormatter(context.parsed.y)}`
                : `${cleanLabel}: ${config.labelFormatter(context.parsed.y)}`;
            }
          }
        }
      },
      animation: false,
      scales: {
        x: {
          offset: true,
          ticks: {
            color: "#8ea7c6",
            autoSkip: false,
            maxRotation: 45,
            minRotation: 45
          },
          grid: {
            color: "rgba(116, 150, 189, 0.08)"
          },
          border: {
            color: "rgba(116, 150, 189, 0.18)"
          }
        },
        y: {
          grace: "10%",
          ticks: {
            color: "#8ea7c6",
            callback: (_, index, ticks) => {
              const tick = ticks[index];
              return config.yTickFormatter(Number(tick.value));
            }
          },
          grid: {
            color: "rgba(116, 150, 189, 0.12)"
          },
          border: {
            color: "rgba(116, 150, 189, 0.18)"
          }
        }
      }
    },
    plugins: [createAggregatePointLabelPlugin(chartKey, pluginSeries, config)]
  });
}

function destroyChart(chartKey) {
  if (state.charts[chartKey]) {
    state.charts[chartKey].destroy();
    delete state.charts[chartKey];
  }
}

function captureChartVisibilityState(chartKey) {
  const chart = state.charts[chartKey];

  if (!chart) {
    return;
  }

  const hiddenLabels = {};

  chart.data.datasets.forEach((dataset, datasetIndex) => {
    const label = getVisibilityLabel(dataset.label);

    if (!label) {
      return;
    }

    if (!chart.isDatasetVisible(datasetIndex)) {
      hiddenLabels[label] = true;
    }
  });

  state.chartVisibility[chartKey] = hiddenLabels;
}

function applyChartVisibilityState(chartKey, datasets) {
  const hiddenLabels = state.chartVisibility[chartKey];

  if (!hiddenLabels) {
    return;
  }

  datasets.forEach((dataset) => {
    const label = getVisibilityLabel(dataset.label);

    if (label && hiddenLabels[label]) {
      dataset.hidden = true;
    }
  });
}

function getVisibilityLabel(label) {
  if (typeof label !== "string" || !label) {
    return "";
  }

  return label.replace(" mediana", "");
}

function handlePersistentLegendClick(event, legendItem, legend) {
  const chart = legend.chart;
  const datasetIndex = legendItem.datasetIndex;
  const dataset = chart.data.datasets[datasetIndex];
  const label = getVisibilityLabel(dataset?.label);

  if (!label) {
    return;
  }

  const matchingDatasetIndices = chart.data.datasets.reduce((indices, currentDataset, currentIndex) => {
    if (getVisibilityLabel(currentDataset.label) === label) {
      indices.push(currentIndex);
    }

    return indices;
  }, []);

  const shouldHide = matchingDatasetIndices.some((index) => chart.isDatasetVisible(index));

  matchingDatasetIndices.forEach((index) => {
    chart.setDatasetVisibility(index, !shouldHide);
  });

  const chartKey = Object.entries(state.charts).find(([, currentChart]) => currentChart === chart)?.[0];

  if (chartKey) {
    state.chartVisibility[chartKey] = state.chartVisibility[chartKey] || {};

    if (shouldHide) {
      state.chartVisibility[chartKey][label] = true;
    } else {
      delete state.chartVisibility[chartKey][label];
    }
  }

  chart.update();
}

function getChartPointRadius(index, specialIndices, liveIndex, lastSessionIndex) {
  if (isHighlightedPoint(index, specialIndices, liveIndex, lastSessionIndex)) {
    return 5;
  }

  return 2.5;
}

function getChartPointColor(index, specialIndices, liveIndex, lastSessionIndex) {
  if (index === specialIndices.min) {
    return "#39a0ff";
  }

  if (index === specialIndices.max) {
    return "#e14d4d";
  }

  if (index === specialIndices.mean) {
    return "#f0c24b";
  }

  if (index === liveIndex) {
    return "#22c55e";
  }

  if (index === lastSessionIndex) {
    return "#a78bfa";
  }

  return "rgba(216, 230, 255, 0.55)";
}

function isSpecialPoint(index, specialIndices) {
  return [specialIndices.min, specialIndices.max, specialIndices.mean].includes(index);
}

function isHighlightedPoint(index, specialIndices, liveIndex, lastSessionIndex) {
  return isSpecialPoint(index, specialIndices) || index === liveIndex || index === lastSessionIndex;
}

function getLiveSegmentBorderDash(context, liveIndex) {
  return liveIndex > 0 && context.p1DataIndex === liveIndex ? [6, 6] : undefined;
}

function withAlphaFromHex(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function hexToRgb(hex) {
  const sanitized = hex.replace("#", "");
  const normalized = sanitized.length === 3
    ? sanitized.split("").map((char) => char + char).join("")
    : sanitized;

  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16)
  };
}

function isClose(left, right) {
  return Math.abs(left - right) < 0.0000001;
}

function collectSeriesLabels(seriesList) {
  return Array.from(new Set(
    seriesList.flatMap((seriesEntry) => seriesEntry.rows.map((row) => formatChartDate(row.fecha)))
  )).sort();
}

function getLastFiniteIndex(values, liveIndex) {
  if (liveIndex >= 0) {
    return -1;
  }

  for (let index = values.length - 1; index >= 0; index -= 1) {
    if (Number.isFinite(values[index])) {
      return index;
    }
  }

  return -1;
}

function createPointLabelPlugin(chartKey, points, specialIndices, config, liveIndex, lastSessionIndex) {
  return {
    id: `pointLabels-${chartKey}`,
    afterDatasetsDraw(chart) {
      const datasetMeta = chart.getDatasetMeta(1);

      if (!datasetMeta || !datasetMeta.data) {
        return;
      }

      const ctx = chart.ctx;
      ctx.save();
      ctx.font = "12px Barlow, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";

      datasetMeta.data.forEach((element, index) => {
        if (!isHighlightedPoint(index, specialIndices, liveIndex, lastSessionIndex)) {
          return;
        }

        const point = points[index];
        if (!point || !Number.isFinite(point.value)) return;
        const label = config.labelFormatter(point.value);
        const placement = chooseSpecialLabelPlacement(chart, element, label, ctx);
        const kind = index === specialIndices.min
          ? "min"
          : index === specialIndices.max
            ? "max"
            : index === specialIndices.mean
              ? "mean"
              : index === liveIndex
                ? "live"
                : "last";

        ctx.fillStyle = kind === "min"
          ? "#39a0ff"
          : kind === "max"
            ? "#ff7b7b"
            : kind === "mean"
              ? "#f0c24b"
              : kind === "live"
                ? "#22c55e"
                : "#a78bfa";
        ctx.textAlign = placement.align;
        ctx.textBaseline = placement.baseline;
        ctx.fillText(label, placement.x, placement.y);
      });

      ctx.restore();
    }
  };
}

function createDualPointLabelPlugin(chartKey, rows, seriesEntries, config, liveIndex, lastSessionIndex) {
  return {
    id: `pointLabels-${chartKey}`,
    afterDatasetsDraw(chart) {
      const ctx = chart.ctx;
      ctx.save();
      ctx.font = "12px Barlow, sans-serif";

      seriesEntries.forEach((series, seriesIndex) => {
        const datasetMeta = chart.getDatasetMeta((seriesIndex * 2) + 1);

        if (!datasetMeta || !datasetMeta.data) {
          return;
        }

        datasetMeta.data.forEach((element, index) => {
          const value = series.values[index];

          if (!Number.isFinite(value) || !isHighlightedPoint(index, series.specialIndices, liveIndex, lastSessionIndex)) {
            return;
          }

          const label = config.labelFormatter(value);
          const placement = chooseSpecialLabelPlacement(chart, element, label, ctx);
          const kind = index === series.specialIndices.min
            ? "min"
            : index === series.specialIndices.max
              ? "max"
              : index === series.specialIndices.mean
                ? "mean"
                : index === liveIndex
                  ? "live"
                  : "last";

          ctx.fillStyle = kind === "min"
            ? "#39a0ff"
            : kind === "max"
              ? "#ff7b7b"
              : kind === "mean"
                ? "#f0c24b"
                : kind === "live"
                  ? "#22c55e"
                  : "#a78bfa";
          ctx.textAlign = placement.align;
          ctx.textBaseline = placement.baseline;
          ctx.fillText(label, placement.x, placement.y);
        });
      });

      ctx.restore();
    }
  };
}

function createAggregatePointLabelPlugin(chartKey, seriesEntries, config) {
  return {
    id: `pointLabels-${chartKey}`,
    afterDatasetsDraw(chart) {
      const ctx = chart.ctx;
      ctx.save();
      ctx.font = "12px Barlow, sans-serif";

      seriesEntries.forEach((series, seriesIndex) => {
        const datasetIndex = (seriesIndex * 2) + 1;
        const datasetMeta = chart.getDatasetMeta(datasetIndex);

        if (!datasetMeta || !datasetMeta.data || !chart.isDatasetVisible(datasetIndex)) {
          return;
        }

        datasetMeta.data.forEach((element, index) => {
          const value = series.values[index];

          if (!Number.isFinite(value) || !isHighlightedPoint(index, series.specialIndices, series.liveIndex, series.lastFiniteIndex)) {
            return;
          }

          const label = config.labelFormatter(value);
          const placement = chooseSpecialLabelPlacement(chart, element, label, ctx);
          const kind = index === series.specialIndices.min
            ? "min"
            : index === series.specialIndices.max
              ? "max"
              : index === series.specialIndices.mean
                ? "mean"
                : index === series.liveIndex
                  ? "live"
                  : "last";

          ctx.fillStyle = kind === "min"
            ? "#39a0ff"
            : kind === "max"
              ? "#ff7b7b"
              : kind === "mean"
                ? "#f0c24b"
                : kind === "live"
                  ? "#22c55e"
                  : "#a78bfa";
          ctx.textAlign = placement.align;
          ctx.textBaseline = placement.baseline;
          ctx.fillText(label, placement.x, placement.y);
        });
      });

      ctx.restore();
    }
  };
}

function chooseSpecialLabelPlacement(chart, element, label, ctx) {
  const chartArea = chart.chartArea;
  const textWidth = ctx.measureText(label).width;
  const horizontalPadding = 12;
  const isNearTop = element.y < chartArea.top + 24;
  const verticalOffset = isNearTop ? 18 : 10;
  const minX = chartArea.left + horizontalPadding;
  const maxX = chartArea.right - horizontalPadding;
  const y = isNearTop ? element.y + verticalOffset : element.y - verticalOffset;
  const baseline = isNearTop ? "top" : "bottom";

  if (element.x + (textWidth / 2) > chartArea.right - 4) {
    return {
      x: maxX,
      y,
      align: "right",
      baseline
    };
  }

  if (element.x - (textWidth / 2) < chartArea.left + 4) {
    return {
      x: minX,
      y,
      align: "left",
      baseline
    };
  }

  return {
    x: element.x,
    y,
    align: "center",
    baseline
  };
}

function chooseMeanLabelPlacement(chart, elementsList, meanPoint, label, ctx) {
  const chartArea = chart.chartArea;
  const metrics = measureChartBadge(ctx, label);
  const offsetY = meanPoint.y < chartArea.top + 32 ? 20 : -20;
  const candidateY = meanPoint.y + offsetY;
  const candidates = [
    { x: chartArea.right - 10, y: candidateY, align: "right" },
    { x: chartArea.left + 10, y: candidateY, align: "left" },
    { x: (chartArea.left + chartArea.right) / 2, y: candidateY, align: "center" },
    { x: chartArea.right - 10, y: meanPoint.y - offsetY, align: "right" }
  ];

  let bestCandidate = candidates[0];
  let bestScore = Number.POSITIVE_INFINITY;

  for (const candidate of candidates) {
    const rect = getBadgeRect(candidate, metrics);
    const overlapScore = elementsList.reduce((score, element) => {
      if (!element) {
        return score;
      }

      const padding = 10;
      const pointRect = {
        left: element.x - padding,
        right: element.x + padding,
        top: element.y - padding,
        bottom: element.y + padding
      };

      return score + (rectanglesOverlap(rect, pointRect) ? 1 : 0);
    }, 0);

    if (overlapScore < bestScore) {
      bestScore = overlapScore;
      bestCandidate = candidate;
    }

    if (overlapScore === 0) {
      return candidate;
    }
  }

  return bestCandidate;
}

function drawChartBadge(ctx, options) {
  const metrics = measureChartBadge(ctx, options.text);
  const rect = getBadgeRect(options, metrics);
  const textX = rect.left + ((rect.right - rect.left) / 2);
  const textY = rect.top + ((rect.bottom - rect.top) / 2);

  ctx.save();
  ctx.fillStyle = options.fillStyle;
  ctx.strokeStyle = options.strokeStyle;
  ctx.lineWidth = 1;
  roundRectPath(ctx, rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top, 8);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = options.textColor;
  ctx.fillText(options.text, textX, textY);
  ctx.restore();
}

function measureChartBadge(ctx, text) {
  const paddingX = 8;
  const paddingY = 5;
  const textWidth = ctx.measureText(text).width;

  return {
    width: textWidth + (paddingX * 2),
    height: 20
  };
}

function getBadgeRect(position, metrics) {
  let left = position.x;

  if (position.align === "right") {
    left = position.x - metrics.width;
  } else if (position.align === "center") {
    left = position.x - (metrics.width / 2);
  }

  return {
    left,
    right: left + metrics.width,
    top: position.y - (metrics.height / 2),
    bottom: position.y + (metrics.height / 2)
  };
}

function rectanglesOverlap(leftRect, rightRect) {
  return !(
    leftRect.right < rightRect.left ||
    leftRect.left > rightRect.right ||
    leftRect.bottom < rightRect.top ||
    leftRect.top > rightRect.bottom
  );
}

function roundRectPath(ctx, x, y, width, height, radius) {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + safeRadius, y);
  ctx.lineTo(x + width - safeRadius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + safeRadius);
  ctx.lineTo(x + width, y + height - safeRadius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - safeRadius, y + height);
  ctx.lineTo(x + safeRadius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - safeRadius);
  ctx.lineTo(x, y + safeRadius);
  ctx.quadraticCurveTo(x, y, x + safeRadius, y);
  ctx.closePath();
}

function formatStoredRelation(value) {
  return new Intl.NumberFormat("es-AR", {
    useGrouping: false,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(value);
}

function syncStatus() {
  if (!state.historyByDate.length) {
    return;
  }

  const totalRows = buildRowsByDate(state.historyByDate, Number(elements.base1Select.value), Number(elements.base2Select.value)).length;
  const totalFechas = state.sourceStats?.totalDates ?? totalRows;
  const sourceText = state.sourceStats?.source === "local" ? "cache local" : state.sourceStats?.source === "remote" ? "fuente remota" : "datos disponibles";
  const refreshText = state.autoRefreshEnabled
    ? `Auto-refresh activo cada ${state.autoRefreshSeconds}s (proxima en ${formatCountdown()})`
    : "Auto-refresh manual";
  const liveStatusText = `Estado Live: ${renderStatusState(state.liveStatus)} (${state.liveConnection})`;
  const updatedText = state.lastUpdatedAt
    ? `Ultima actualizacion: ${formatTime(state.lastUpdatedAt)}`
    : "Ultima actualizacion: -";
  const collapsedStatusText = renderStatusState(getCollapsedStatusLabel());
  const collapsedCountdown = state.autoRefreshEnabled ? formatCountdown() : "-";
  const collapsedSummary = `Estado: ${collapsedStatusText} | ${collapsedCountdown} | Ultimo: ${state.lastUpdatedAt ? formatTime(state.lastUpdatedAt) : "-"}`;

  setStatus(
    `Se cargaron ${totalRows} filas. Fechas detectadas: ${totalFechas}. Origen: ${sourceText}.`,
    `${refreshText}. ${liveStatusText}.`,
    updatedText,
    collapsedSummary
  );
}

function formatTime(value) {
  const date = value instanceof Date ? value : new Date(value);

  return new Intl.DateTimeFormat("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(date);
}

function getCollapsedStatusLabel() {
  return state.liveStatus;
}

function formatCountdown() {
  if (!state.autoRefreshEnabled || !state.nextRefreshAt) {
    return "-";
  }

  if (state.isLoadingLive) {
    return "...";
  }

  const remainingMs = state.nextRefreshAt.getTime() - Date.now();

  if (remainingMs <= 0) {
    return "0s";
  }

  return `${Math.ceil(remainingMs / 1000)}s`;
}

function parseHistoryPayload(payload, vencimientoFilter = null) {
  if (!payload || !Array.isArray(payload.values) || payload.values.length < 2) {
    return {
      historyByDate: [],
      availableStrikes: [],
      availableVencimientos: [],
      sourceStats: { totalRows: 0, totalDates: 0 }
    };
  }

  const strikes = new Set();
  const vencimientos = new Set();
  const byDate = new Map();
  let totalRows = 0;

  payload.values.slice(1).forEach((rawRow) => {
    const row = normalizeSourceRow(rawRow);

    if (!row) {
      return;
    }

    if ((row.isCall || row.isPut) && row.vencimiento) {
      vencimientos.add(row.vencimiento);

      if (vencimientoFilter && row.vencimiento !== vencimientoFilter) {
        return;
      }
    }

    totalRows += 1;

    if (!byDate.has(row.fechaRaw)) {
      byDate.set(row.fechaRaw, {
        fechaRaw: row.fechaRaw,
        ggal: NaN,
        calls: {},
        puts: {}
      });
    }

    const entry = byDate.get(row.fechaRaw);

    if (row.isUnderlying) {
      entry.ggal = row.last;
    }

    if (row.isCall && Number.isFinite(row.strike)) {
      const key = strikeKey(row.strike);
      entry.calls[key] = row.last;
      strikes.add(row.strike);
      return;
    }

    if (row.isPut && Number.isFinite(row.strike)) {
      const key = strikeKey(row.strike);
      entry.puts[key] = row.last;
      strikes.add(row.strike);
    }
  });

  return {
    historyByDate: Array.from(byDate.values()),
    availableStrikes: Array.from(strikes).sort((left, right) => left - right),
    availableVencimientos: Array.from(vencimientos).sort(),
    sourceStats: {
      totalRows,
      totalDates: byDate.size,
      source: "remote"
    }
  };
}

function normalizeSourceRow(rawRow) {
  const fechaRaw = String(rawRow[0] ?? "").trim();
  const especie = String(rawRow[1] ?? "").trim();
  const last = parseLocaleNumber(rawRow[2]);
  const strike = parseLocaleNumber(rawRow[4]);
  const type = String(rawRow[5] ?? "").trim().toLowerCase();

  if (!fechaRaw || !especie || !Number.isFinite(last)) {
    return null;
  }

  const isCall = type === "call";
  const isPut = type === "put";

  return {
    fechaRaw,
    especie,
    type,
    strike,
    last,
    isUnderlying: especie === "GGAL" || type === "subyacente",
    isCall,
    isPut,
    vencimiento: (isCall || isPut) ? getVencimientoFromTicker(especie) : null
  };
}

function parseLivePayload(payload, todayKey, fallbackGgal) {
  const rows = Array.isArray(payload?.values)
    ? payload.values
    : Array.isArray(payload)
      ? payload
      : [];

  const headerMap = getLiveHeaderMap(rows[0]);
  const byVenc = {};
  let liveGgal = NaN;

  rows.forEach((rawRow, index) => {
    if (!Array.isArray(rawRow) || (headerMap && index === 0)) {
      return;
    }

    if (index === 0 && String(rawRow[0] ?? "").trim().toUpperCase() === "STRIKE") {
      return;
    }

    const row = normalizeLiveRow(rawRow, headerMap);

    if (!row) {
      return;
    }

    const isGgal = row.isUnderlying
      || (row.isCall && row.ticker.startsWith("GFGC"))
      || (row.isPut && row.ticker.startsWith("GFGV"));

    if (!isGgal) {
      return;
    }

    if (row.isUnderlying) {
      liveGgal = row.last;
      return;
    }

    if ((row.isCall || row.isPut) && Number.isFinite(row.strike)) {
      const venc = getVencimientoFromTicker(row.ticker);
      if (!venc) return;
      if (!byVenc[venc]) byVenc[venc] = { calls: {}, puts: {} };
      if (row.isCall) byVenc[venc].calls[strikeKey(row.strike)] = row.last;
      else byVenc[venc].puts[strikeKey(row.strike)] = row.last;
    }
  });

  // Merge newly discovered vencimientos into state and update the selector
  const foundVencimientos = Object.keys(byVenc);
  let newVencFound = false;
  foundVencimientos.forEach(v => {
    if (!state.availableVencimientos.includes(v)) {
      state.availableVencimientos.push(v);
      newVencFound = true;
    }
  });

  if (newVencFound) {
    if (!state.selectedVencimiento || !state.availableVencimientos.includes(state.selectedVencimiento)) {
      state.selectedVencimiento = getSortedVencimientos(state.availableVencimientos)[0] ?? null;
    }
    populateVencimientoSelector();
  }

  // Return the entry for the selected vencimiento, falling back to the first found
  const sortedFound = getSortedVencimientos(foundVencimientos);
  const targetVenc = (state.selectedVencimiento && byVenc[state.selectedVencimiento])
    ? state.selectedVencimiento
    : sortedFound[0];

  if (!targetVenc || !byVenc[targetVenc]) return null;

  const { calls, puts } = byVenc[targetVenc];
  if (!Object.keys(calls).length && !Object.keys(puts).length) return null;

  return {
    fechaRaw: todayKey,
    ggal: Number.isFinite(liveGgal) ? liveGgal : fallbackGgal,
    calls,
    puts
  };
}

function getLiveHeaderMap(headerRow) {
  if (!Array.isArray(headerRow)) {
    return null;
  }

  const normalizedHeaders = headerRow.map((value) => normalizeHeaderLabel(value));

  if (!normalizedHeaders.some(Boolean)) {
    return null;
  }

  const tickerIndex = findHeaderIndex(normalizedHeaders, ["ticker", "especie", "simbolo", "symbol"]);
  const typeIndex = findHeaderIndex(normalizedHeaders, ["tipo", "type"]);
  const strikeIndex = findHeaderIndex(normalizedHeaders, ["strike", "base", "ejercicio"]);
  const lastIndex = findHeaderIndex(normalizedHeaders, ["last", "ultimo", "precio", "cotizacion", "cierre"]);

  if ([tickerIndex, typeIndex, strikeIndex, lastIndex].every((index) => index < 0)) {
    return null;
  }

  return {
    tickerIndex,
    typeIndex,
    strikeIndex,
    lastIndex
  };
}

function normalizeLiveRow(rawRow, headerMap) {
  const strikeCell = getLiveCellValue(rawRow, headerMap?.strikeIndex, 0);
  const tickerCell = getLiveCellValue(rawRow, headerMap?.tickerIndex, headerMap?.strikeIndex ?? 0);
  const typeCell = getLiveCellValue(rawRow, headerMap?.typeIndex, 1);
  const strikeLabel = String(strikeCell ?? "").trim().toUpperCase();
  const ticker = String(tickerCell ?? "").trim().toUpperCase();
  const type = String(typeCell ?? "").trim().toLowerCase();
  const strike = parseLocaleNumber(strikeCell);
  const last = parseLocaleNumber(getLiveCellValue(rawRow, headerMap?.lastIndex, 4));

  if (!Number.isFinite(last)) {
    return null;
  }

  return {
    strikeLabel,
    ticker,
    type,
    strike,
    last,
    isUnderlying: strikeLabel === "GGAL" && type === "suby",
    isCall: type === "call",
    isPut: type === "put"
  };
}

function getLiveCellValue(rawRow, headerIndex, fallbackIndex) {
  if (Number.isInteger(headerIndex) && headerIndex >= 0) {
    return rawRow[headerIndex];
  }

  return rawRow[fallbackIndex];
}

function findHeaderIndex(headers, aliases) {
  return headers.findIndex((header) => aliases.some((alias) => header.includes(alias)));
}

function normalizeHeaderLabel(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function strikeKey(value) {
  return String(Math.round(Number(value)));
}

function isValidRow(row) {
  return row.fecha && Number.isFinite(row.ggal) && Number.isFinite(row.strikeBase1) &&
    Number.isFinite(row.lastBase1) && Number.isFinite(row.strikeBase2) && Number.isFinite(row.lastBase2);
}

function getBaseExtrinsicValue(strike, optionPrice, ggal, optionType) {
  const raw = optionType === "put"
    ? optionPrice - Math.max(0, strike - ggal)
    : optionPrice - Math.max(0, ggal - strike);
  return Math.max(0, raw);
}

function getAnnualizedBaseRate(strike, optionPrice, ggal, daysToOpex, rateDays, optionType) {
  if (!Number.isFinite(strike) || !Number.isFinite(optionPrice) || !Number.isFinite(ggal) ||
    !Number.isFinite(daysToOpex) || !Number.isFinite(rateDays) || ggal === 0 || daysToOpex <= 0) {
    return NaN;
  }

  const baseExtrinsic = divide(getBaseExtrinsicValue(strike, optionPrice, ggal, optionType), ggal);
  return baseExtrinsic * divide(rateDays, daysToOpex);
}

function getCompoundRate(strike, optionPrice, ggal, daysToOpex, rateDays, optionType) {
  if (!Number.isFinite(strike) || !Number.isFinite(optionPrice) || !Number.isFinite(ggal) ||
    !Number.isFinite(daysToOpex) || !Number.isFinite(rateDays) || ggal === 0 || daysToOpex <= 0) {
    return NaN;
  }
  const exponent = rateDays / daysToOpex;
  if (optionType === "call") {
    return Math.pow(1 + (strike + optionPrice - ggal) / ggal, exponent) - 1;
  }
  return Math.pow(1 + (ggal + optionPrice - strike) / ggal, exponent) - 1;
}

const ANALIZADOR_MIN_HIST_SAMPLES = 5;

function analizadorIsNearMoney(strike, ggal, band) {
  if (!Number.isFinite(ggal) || ggal <= 0) return false;
  const m = strike / ggal;
  return m >= (1 - band) && m <= (1 + band);
}

function getAnalizadorHistVeRatios(strike, isCall, band) {
  const result = [];
  for (const entry of state.historyByDate) {
    if (!Number.isFinite(entry.ggal) || entry.ggal <= 0) continue;
    if (!analizadorIsNearMoney(strike, entry.ggal, band)) continue;
    const sk = strikeKey(strike);
    const price = isCall ? entry.calls?.[sk] : entry.puts?.[sk];
    if (!Number.isFinite(price) || price <= 0) continue;
    const ve = getBaseExtrinsicValue(strike, price, entry.ggal, isCall ? "call" : "put");
    const ratio = ve / entry.ggal;
    if (Number.isFinite(ratio) && ratio >= 0) result.push(ratio);
  }
  return result.sort((a, b) => a - b);
}

function getAnalizadorHistIVs(strike, isCall, band, r) {
  const result = [];
  for (const entry of state.historyByDate) {
    if (!Number.isFinite(entry.ggal) || entry.ggal <= 0) continue;
    if (!analizadorIsNearMoney(strike, entry.ggal, band)) continue;
    const sk = strikeKey(strike);
    const price = isCall ? entry.calls?.[sk] : entry.puts?.[sk];
    if (!Number.isFinite(price) || price <= 0) continue;
    const dte = getDaysToOpex(entry.fechaRaw);
    if (!Number.isFinite(dte) || dte <= 0) continue;
    const T = dte / 365;
    const iv = greeksBSComputeIV(price, entry.ggal, strike, T, r, isCall);
    if (Number.isFinite(iv) && iv > 0) result.push(iv);
  }
  return result.sort((a, b) => a - b);
}

function getAnalizadorHistFiguraCost(s1, s2, figureType, band) {
  const result = [];
  const sk1 = strikeKey(s1);
  const sk2 = strikeKey(s2);
  const width = s2 - s1;
  if (width <= 0) return result;
  for (const entry of state.historyByDate) {
    if (!Number.isFinite(entry.ggal) || entry.ggal <= 0) continue;
    if (!analizadorIsNearMoney(s1, entry.ggal, band)) continue;
    if (!analizadorIsNearMoney(s2, entry.ggal, band)) continue;
    const c1 = entry.calls?.[sk1], c2 = entry.calls?.[sk2];
    const p1 = entry.puts?.[sk1],  p2 = entry.puts?.[sk2];
    let norm;
    if (figureType === "bullcall") {
      if (!Number.isFinite(c1) || !Number.isFinite(c2)) continue;
      norm = (c1 - c2) / width;
    } else if (figureType === "bearput") {
      if (!Number.isFinite(p1) || !Number.isFinite(p2)) continue;
      norm = (p2 - p1) / width;
    } else if (figureType === "callratio") {
      if (!Number.isFinite(c1) || !Number.isFinite(c2)) continue;
      norm = Math.abs(c1 - 2 * c2) / entry.ggal;
    } else if (figureType === "putratio") {
      if (!Number.isFinite(p1) || !Number.isFinite(p2)) continue;
      norm = Math.abs(p2 - 2 * p1) / entry.ggal;
    } else if (figureType === "callri") {
      if (!Number.isFinite(c1) || !Number.isFinite(c2)) continue;
      norm = (2 * c2 - c1) / entry.ggal;
    } else if (figureType === "putri") {
      if (!Number.isFinite(p1) || !Number.isFinite(p2)) continue;
      norm = (2 * p1 - p2) / entry.ggal;
    } else {
      continue;
    }
    if (Number.isFinite(norm)) result.push(norm);
  }
  return result.sort((a, b) => a - b);
}

function parseLocaleNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : NaN;
  }

  if (typeof value !== "string") {
    return Number.isFinite(value) ? value : NaN;
  }

  const sanitized = value
    .replace(/\$/g, "")
    .replace(/\s/g, "")
    .trim();

  if (!sanitized) {
    return NaN;
  }

  const hasComma = sanitized.includes(",");
  const hasDot = sanitized.includes(".");

  if (hasComma && hasDot) {
    const lastComma = sanitized.lastIndexOf(",");
    const lastDot = sanitized.lastIndexOf(".");

    if (lastComma > lastDot) {
      return Number(sanitized.replace(/\./g, "").replace(/,/g, "."));
    }

    return Number(sanitized.replace(/,/g, ""));
  }

  if (hasComma) {
    return Number(sanitized.replace(/\./g, "").replace(/,/g, "."));
  }

  return Number(sanitized);
}

function formatDate(value) {
  if (!value) {
    return "";
  }

  const [year, month, day] = String(value).split("-");

  if (!year || !month || !day) {
    return String(value);
  }

  return `${day}/${month}/${year.slice(-2)}`;
}

function parseDateKeyAsUtc(value) {
  const [year, month, day] = String(value).split("-").map(Number);

  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return NaN;
  }

  return Date.UTC(year, month - 1, day);
}

function getActiveOpexDateKey() {
  if (state.selectedVencimiento) {
    return calcOpexDateKeyForVencimiento(state.selectedVencimiento) ?? CONFIG.currentOpexDate;
  }

  return CONFIG.currentOpexDate;
}

function getDaysToOpex(dateKey) {
  const currentDateUtc = parseDateKeyAsUtc(dateKey);
  const opexDateUtc = parseDateKeyAsUtc(getActiveOpexDateKey());

  if (!Number.isFinite(currentDateUtc) || !Number.isFinite(opexDateUtc)) {
    return NaN;
  }

  return Math.round((opexDateUtc - currentDateUtc) / 86400000);
}

function getTodayDateKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatChartDate(value) {
  if (!value) {
    return "";
  }

  const parts = String(value).split("/");

  if (parts.length < 2) {
    return String(value);
  }

  return `${parts[0]}/${parts[1]}`;
}

function formatStrikeTitle(value) {
  if (!Number.isFinite(value)) {
    return "0";
  }

  const normalized = String(Math.round(value));
  return normalized.length >= 5
    ? normalized.slice(0, 3)
    : normalized.slice(0, 2);
}

function formatOptionLabel(optionType, strike, compact = true) {
  const prefix = optionType === "put" ? "P" : "C";

  if (!Number.isFinite(strike)) {
    return compact ? `${prefix}0` : `${prefix}0`;
  }

  return compact
    ? `${prefix}${formatStrikeTitle(strike)}`
    : `${prefix}${formatNumber(strike, 0)}`;
}

function formatCompactNumber(value, decimals) {
  if (!Number.isFinite(value)) {
    return "0";
  }

  const fixed = value.toFixed(decimals);
  return fixed
    .replace(/\.?0+$/, "")
    .replace(".", ",");
}

function formatNumber(value, decimals) {
  if (!Number.isFinite(value)) {
    return "-";
  }

  return new Intl.NumberFormat("es-AR", {
    useGrouping: false,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(value);
}

function formatGroupedNumber(value, decimals) {
  if (!Number.isFinite(value)) {
    return "-";
  }

  return new Intl.NumberFormat("es-AR", {
    useGrouping: true,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(value);
}

function formatCurrency(value) {
  if (!Number.isFinite(value)) {
    return "-";
  }

  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    useGrouping: false,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

function formatGroupedCurrency(value) {
  if (!Number.isFinite(value)) {
    return "-";
  }

  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    useGrouping: true,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

function formatPercent(value) {
  if (!Number.isFinite(value)) {
    return "-";
  }

  return new Intl.NumberFormat("es-AR", {
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

function clampInteger(value, min, max, fallback) {
  const parsed = Math.round(Number(value));

  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, parsed));
}

function clampDecimal(value, min, max, fallback) {
  const parsed = Number(String(value).replace(/,/g, "."));

  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, parsed));
}

function divide(dividend, divisor) {
  if (!Number.isFinite(dividend) || !Number.isFinite(divisor) || divisor === 0) {
    return NaN;
  }

  return dividend / divisor;
}

function setStatus(message, metaMessage = "", updateMessage = "", collapsedSummary = "") {
  elements.statusMessage.textContent = message;
  elements.statusMetaMessage.innerHTML = metaMessage;
  elements.statusUpdateMessage.textContent = updateMessage;
  elements.statusCollapsedSummary.innerHTML = collapsedSummary;
}

function syncParametrosSummary() {
  const mode = state.viewMode;
  const isChain   = mode === "chain";
  const isRatio   = mode === "ratio";
  const isGreigas = mode === "griegas";
  const isTasas   = mode === "tasas";
  const isMultiple = mode === "multiple";
  const isChainLike = isChain || isRatio || isGreigas;

  const venIdx = elements.vencimientoSelect.selectedIndex;
  const venText = venIdx >= 0 ? elements.vencimientoSelect.options[venIdx].text : "-";

  const parts = [`Vencimiento: ${venText}`];

  if (isChainLike) {
    const strikeText = elements.strikeRangeSelect.value === "all" ? "Todos" : "Cercanos";
    parts.push(`Strikes: ${strikeText}`);
    if (isGreigas) {
      const tasaR = parseFloat(elements.tasaRInput.value) || 0;
      parts.push(`Tasa r: ${tasaR}%`);
      const ggal = elements.ggalOverrideInput.hidden
        ? elements.ggalOverrideLabel.textContent
        : formatNumber(parseFloat(elements.ggalOverrideInput.value) || 0, 0);
      if (ggal && ggal !== "--") parts.push(`Subyacente: ${ggal}`);
      const dte = elements.dteInput.hidden
        ? elements.dteLabel.textContent
        : elements.dteInput.value;
      if (dte && dte !== "--") parts.push(`DTE: ${dte}`);
    }
  } else {
    const fdIdx = elements.fechaDesdeSelect.selectedIndex;
    if (fdIdx >= 0) parts.push(`Fecha: ${elements.fechaDesdeSelect.options[fdIdx].text}`);
    const b1Type = state.optionTypes.base1 === "put" ? "Put" : "Call";
    const b2Type = state.optionTypes.base2 === "put" ? "Put" : "Call";
    const b1 = Number(elements.base1Select.value);
    const b2 = Number(elements.base2Select.value);
    parts.push(`Base 1: ${b1Type} ${Number.isFinite(b1) ? formatNumber(b1, 0) : "-"}`);
    parts.push(`Base 2: ${b2Type} ${Number.isFinite(b2) ? formatNumber(b2, 0) : "-"}`);
    if (!isTasas) {
      const lotes    = clampInteger(elements.lotesInput.value, 1, 500, CONFIG.defaultLotes);
      const relation = clampDecimal(elements.relationInput.value, 0, 10, CONFIG.defaultRelation);
      const rateDays = clampInteger(elements.rateDaysInput.value, 1, 5000, CONFIG.defaultRateDays);
      parts.push(`Lotes: ${lotes}`);
      parts.push(`Relacion: ${Number.isFinite(relation) ? formatStoredRelation(relation) : "-"}`);
      parts.push(`Dias tasa: ${rateDays}`);
      if (isMultiple) {
        const crossCount = clampInteger(elements.crossCountInput.value, 0, 20, CONFIG.defaultCrossCount);
        parts.push(`Cruces: ${crossCount}`);
      }
    }
  }

  elements.parametrosCollapsedSummary.textContent = parts.join(" | ");
}

function syncCollapsedPanelSummaries(base1Strike, base2Strike, lotes, relation, rateDays, crossCount) {
  syncParametrosSummary();

  if (state.viewMode === "chain") {
    elements.legendCollapsedSummary.innerHTML = `<span class="summary-dots">
      <span class="summary-dot-item"><span class="chain-badge-green legend-badge-sample"></span><span>&lt;33%</span></span>
      <span class="summary-dot-item"><span class="chain-badge-yellow legend-badge-sample"></span><span>33&ndash;66%</span></span>
      <span class="summary-dot-item"><span class="chain-badge-red legend-badge-sample"></span><span>&gt;66%</span></span>
    </span>`;
  } else if (state.viewMode === "ratio") {
    elements.legendCollapsedSummary.innerHTML = `<span class="summary-dots">
      <span class="summary-dot-item"><span class="chain-badge-green legend-badge-sample"></span><span>&lt;1.5x</span></span>
      <span class="summary-dot-item"><span class="chain-badge-yellow legend-badge-sample"></span><span>1.5&ndash;2.2x</span></span>
      <span class="summary-dot-item"><span class="chain-badge-red legend-badge-sample"></span><span>&gt;2.2x</span></span>
    </span>`;
  } else {
    elements.legendCollapsedSummary.innerHTML = `
      <span class="summary-dots">
        <span class="summary-dot-item"><span class="metric-dot legend-dot legend-dot-max"></span><span>Maximo</span></span>
        <span class="summary-dot-item"><span class="metric-dot legend-dot legend-dot-min"></span><span>Minimo</span></span>
        <span class="summary-dot-item"><span class="metric-dot legend-dot legend-dot-mid"></span><span>Cercano mediana</span></span>
        <span class="summary-dot-item"><span class="metric-dot legend-dot legend-dot-live"></span><span>Live</span></span>
        <span class="summary-dot-item"><span class="metric-dot legend-dot legend-dot-last"></span><span>Ultimo</span></span>
        <span class="summary-dot-item"><span class="legend-mean-line"></span><span>Mediana serie</span></span>
      </span>
    `;
  }
}

function renderStatusState(status) {
  const normalized = status === "Ok" || status === "Error" || status === "Actualizando"
    ? status
    : "Actualizando";
  const cssClass = normalized === "Ok"
    ? "status-state-ok"
    : normalized === "Error"
      ? "status-state-error"
      : "status-state-working";

  return `<span class="status-state ${cssClass}">${normalized}</span>`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function openCacheDb() {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(CONFIG.dbName, CONFIG.dbVersion);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(CONFIG.dbStore)) {
        db.createObjectStore(CONFIG.dbStore);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("No se pudo abrir indexedDB"));
  });
}

async function readCachedPayload() {
  const db = await openCacheDb();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(CONFIG.dbStore, "readonly");
    const store = transaction.objectStore(CONFIG.dbStore);
    const request = store.get(CONFIG.dbKey);

    request.onsuccess = () => {
      db.close();
      const result = request.result;
      resolve(result?.payload ?? null);
    };

    request.onerror = () => {
      db.close();
      reject(request.error ?? new Error("No se pudo leer indexedDB"));
    };
  });
}

async function writeCachedPayload(payload) {
  const db = await openCacheDb();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(CONFIG.dbStore, "readwrite");
    const store = transaction.objectStore(CONFIG.dbStore);
    const request = store.put({
      payload,
      savedAt: new Date().toISOString()
    }, CONFIG.dbKey);

    request.onsuccess = () => {
      db.close();
      resolve();
    };

    request.onerror = () => {
      db.close();
      reject(request.error ?? new Error("No se pudo guardar indexedDB"));
    };
  });
}

async function clearCachedPayload() {
  const db = await openCacheDb();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(CONFIG.dbStore, "readwrite");
    const store = transaction.objectStore(CONFIG.dbStore);
    const request = store.delete(CONFIG.dbKey);

    request.onsuccess = () => {
      db.close();
      resolve();
    };

    request.onerror = () => {
      db.close();
      reject(request.error ?? new Error("No se pudo limpiar indexedDB"));
    };
  });
}

// ─── Live Chart / Intraday ────────────────────────────────────────────────────

async function loadCachedIntradayData() {
  const db = await openCacheDb();
  return new Promise((resolve) => {
    const transaction = db.transaction(CONFIG.dbStore, "readonly");
    const store = transaction.objectStore(CONFIG.dbStore);
    const request = store.get(CONFIG.dbKeyIntraday);
    request.onsuccess = () => {
      db.close();
      resolve(request.result?.data ?? []);
    };
    request.onerror = () => { db.close(); resolve([]); };
  });
}

async function saveIntradayDataToCache(data) {
  const db = await openCacheDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(CONFIG.dbStore, "readwrite");
    const store = transaction.objectStore(CONFIG.dbStore);
    const request = store.put({ data, savedAt: new Date().toISOString() }, CONFIG.dbKeyIntraday);
    request.onsuccess = () => { db.close(); resolve(); };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}

async function clearIntradayCache() {
  const db = await openCacheDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(CONFIG.dbStore, "readwrite");
    const store = transaction.objectStore(CONFIG.dbStore);
    const request = store.delete(CONFIG.dbKeyIntraday);
    request.onsuccess = () => { db.close(); resolve(); };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}

async function _dbGet(key) {
  const db = await openCacheDb();
  return new Promise((resolve) => {
    const t = db.transaction(CONFIG.dbStore, "readonly");
    const req = t.objectStore(CONFIG.dbStore).get(key);
    req.onsuccess = () => { db.close(); resolve(req.result ?? null); };
    req.onerror = () => { db.close(); resolve(null); };
  });
}

async function _dbPut(key, value) {
  const db = await openCacheDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(CONFIG.dbStore, "readwrite");
    const req = t.objectStore(CONFIG.dbStore).put(value, key);
    req.onsuccess = () => { db.close(); resolve(); };
    req.onerror = () => { db.close(); reject(req.error); };
  });
}

function _costoRiCacheKey(params) {
  return `costoRi-${params.base1Strike}${params.base1Type[0]}-${params.base2Strike}${params.base2Type[0]}-${params.lotes}-${params.relation}`;
}

async function loadCachedCostoRi(params) {
  const row = await _dbGet(_costoRiCacheKey(params));
  if (!row) return null;
  // Solo es válido si fue calculado con el mismo snapshot intradiario
  if (row.intradayLastTs !== state.intradayLastTs) return null;
  return row.series ?? null;
}

async function saveCostoRiCache(params, series) {
  await _dbPut(_costoRiCacheKey(params), {
    series,
    intradayLastTs: state.intradayLastTs,
    savedAt: new Date().toISOString(),
  });
}

async function _ensureCostoRiCache() {
  const p = state.liveChartParams;
  if (!p) return;

  // Si ya está computado en memoria para este snapshot, renderizar directamente
  if (state._costoRiChartData) {
    renderLiveChart();
    return;
  }

  // Intentar cargar desde IndexedDB
  try {
    const cached = await loadCachedCostoRi(p);
    if (cached) {
      state._costoRiChartData = cached;
      renderLiveChart();
      return;
    }
  } catch (e) {
    console.warn("[LiveChart] no se pudo leer cache costoRi", e);
  }

  // Calcular desde los datos intradiarios
  if (state.intradayData.length === 0) return;

  const t1 = _findIntradayTicker(p.base1Strike, p.base1Type);
  const t2 = _findIntradayTicker(p.base2Strike, p.base2Type);
  if (!t1 || !t2) {
    console.warn("[LiveChart] no se encontraron tickers para RC/RI", p);
    return;
  }

  const map1 = new Map();
  const map2 = new Map();
  for (const row of state.intradayData) {
    if (row.price == null) continue;
    if (row.ticker === t1) map1.set(row.time, row.price);
    if (row.ticker === t2) map2.set(row.time, row.price);
  }

  const series = [];
  for (const [time, price1] of map1) {
    const price2 = map2.get(time);
    if (price2 != null) {
      series.push({ time, value: (price1 - price2 * p.relation) * p.lotes });
    }
  }
  series.sort((a, b) => a.time - b.time);

  state._costoRiChartData = series;
  void saveCostoRiCache(p, series);
  renderLiveChart();
}

function getIntradayUrl(afterTs) {
  const base = CONFIG.liveUrlBase.replace("endpoint=Live", "endpoint=intraday_incremental") + "&sheet=Intradiario";
  if (afterTs) return `${base}&after_ts=${encodeURIComponent(afterTs)}`;
  return base;
}

function getIntradayDefaultAfterTs() {
  const now = new Date();
  const dow = now.getDay();
  const daysFromMonday = (dow === 0 ? 6 : dow - 1);
  const monday = new Date(now);
  monday.setDate(now.getDate() - daysFromMonday);
  monday.setHours(10, 30, 0, 0);
  return _formatIntradayTs(monday);
}

function _parseIntradayRawTs(raw) {
  // raw format: 'DD/MM/YY HH:MM' e.g. '24/11/26 18:09'
  const [datePart, timePart] = raw.trim().split(" ");
  const [dd, mm, yy] = datePart.split("/");
  const [hh, min] = timePart.split(":");
  // Date.UTC: lightweight-charts renders in UTC, so we store ART market hours AS UTC
  // so the chart shows 10:30 instead of 13:30 (which would happen with local→UTC conversion)
  return new Date(Date.UTC(2000 + Number(yy), Number(mm) - 1, Number(dd), Number(hh), Number(min), 0));
}

function _formatIntradayTs(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm}:00`;
}

function parseIntradayPayload(payload) {
  const values = payload?.values;
  if (!Array.isArray(values) || values.length < 2) return [];
  // values[0] = header: ['Fecha','Ticker','Last','Strike','Bid','Offer','Var%','High','Low','Volumen']
  return values.slice(1)
    .filter(r => r && r[0] && r[1])
    .map(r => {
      const rawTs = r[0];
      const d = _parseIntradayRawTs(rawTs);
      const time = Math.floor(d.getTime() / 1000);
      const last = r[2] !== "---" && r[2] !== "" ? Number(r[2]) : null;
      const bid  = r[4] !== "---" && r[4] !== "" ? Number(r[4]) : null;
      const offer = r[5] !== "---" && r[5] !== "" ? Number(r[5]) : null;
      const price = last ?? (bid != null && offer != null ? (bid + offer) / 2 : bid ?? offer ?? null);
      return { time, ticker: String(r[1]), strike: r[3], price, rawTs };
    });
}

async function loadIntradayData() {
  if (state.isLoadingIntraday) return;

  // En modo costoRi con datos ya cargados, calcular/renderizar sin re-fetchar
  if (state.liveChartMode === "costoRi" && state.intradayData.length > 0) {
    void _ensureCostoRiCache();
    return;
  }

  // Throttle: no fetchar más de una vez por minuto (datos con resolución de 1 min)
  const now = Date.now();
  if (state.intradayLastFetchAt && (now - state.intradayLastFetchAt) < 60_000) {
    renderLiveChart();
    return;
  }

  state.isLoadingIntraday = true;
  state.intradayLastFetchAt = now;
  try {
    if (state.intradayData.length === 0) {
      try {
        const cached = await loadCachedIntradayData();
        if (cached.length > 0) {
          // Auto-purge si el caché tiene timestamps de antes de 2026 (parse incorrecto anterior)
          const minValid = Date.UTC(2026, 0, 1) / 1000;
          if (cached[0].time < minValid) {
            console.warn("[LiveChart] caché con timestamps incorrectos — purgando automáticamente");
            await clearIntradayCache();
          } else {
            state.intradayData = cached;
            state.intradayLastTs = _maxIntradayTs(cached);
          }
        }
      } catch (e) {
        console.warn("[LiveChart] no se pudo leer cache intraday", e);
      }
    }

    const afterTs = state.intradayLastTs ?? getIntradayDefaultAfterTs();
    const res = await fetch(getIntradayUrl(afterTs), { cache: "no-store" });
    if (!res.ok) throw new Error(`intraday fetch error ${res.status}`);
    const payload = await res.json();
    const newPoints = parseIntradayPayload(payload);
    if (newPoints.length > 0) {
      state.intradayData = [...state.intradayData, ...newPoints];
      state.intradayLastTs = _maxIntradayTs(newPoints);
      void saveIntradayDataToCache(state.intradayData);
      console.log(`[LiveChart] +${newPoints.length} puntos | next after_ts: ${state.intradayLastTs}`);
    } else {
      console.log("[LiveChart] sin datos nuevos");
    }
  } catch (e) {
    console.warn("[LiveChart] no se pudo cargar intraday", e);
  } finally {
    state.isLoadingIntraday = false;
  }

  if (state.liveChartMode === "costoRi") {
    void _ensureCostoRiCache();
  } else {
    renderLiveChart();
  }
}

function _maxIntradayTs(points) {
  let maxTime = -Infinity;
  let maxRaw = null;
  for (const p of points) {
    if (p.time > maxTime) { maxTime = p.time; maxRaw = p.rawTs; }
  }
  if (!maxRaw) return null;
  // +1 min: el servidor devuelve rows donde fecha >= after_ts (inclusive),
  // así la próxima llamada recibe solo datos POSTERIORES a este lote
  const d = _parseIntradayRawTs(maxRaw);
  d.setUTCMinutes(d.getUTCMinutes() + 1);
  return _formatIntradayTs(d);
}

async function purgeIntradayData() {
  state.liveChartMode = "single";
  state.liveChartParams = null;
  state._costoRiChartData = null;
  state.intradayData = [];
  state.intradayLastTs = null;
  state.intradayLastFetchAt = null;
  state._liveChartFitted = false;
  if (state._liveChart) {
    state._liveChart.remove();
    state._liveChart = null;
    state._liveChartSeries = null;
  }
  try { await clearIntradayCache(); } catch (e) { console.warn("[LiveChart] error al purgar cache", e); }
  await loadIntradayData();
}

function _findIntradayTicker(strike, optionType) {
  const typeChar = optionType === "put" ? "V" : "C";
  const strikeStr = String(Math.round(strike));
  const tickers = [...new Set(state.intradayData.map(r => r.ticker))];
  const ven = state.selectedVencimiento ?? "";
  const withVen = tickers.find(t =>
    t.length > 3 && t[3] === typeChar && t.includes(strikeStr) && t.endsWith(ven)
  );
  if (withVen) return withVen;
  return tickers.find(t => t.length > 3 && t[3] === typeChar && t.includes(strikeStr)) ?? null;
}

function _defaultIntradayTicker(tickers) {
  const ggal = state.liveEntry?.ggal ?? getLatestHistoricalGgal();
  if (!Number.isFinite(ggal) || !tickers.length) return tickers[0] ?? null;

  const withStrike = tickers
    .map(t => ({ ticker: t, strike: Number(t.match(/\d+/)?.[0] ?? 0) }))
    .filter(t => t.strike > 0 && t.strike <= ggal);

  if (!withStrike.length) return tickers[0];
  const maxStrike = Math.max(...withStrike.map(t => t.strike));
  const atStrike = withStrike.filter(t => t.strike === maxStrike);
  const call = atStrike.find(t => /C/i.test(t.ticker.replace(/^[A-Z]{3}/, "")));
  return (call ?? atStrike[0]).ticker;
}

function _syncLiveChartTickerSelect() {
  const select = elements.liveChartTickerSelect;
  if (!select) return;

  if (state.liveChartMode === "costoRi" && state.liveChartParams) {
    select.style.display = "none";
    return;
  }

  select.style.display = "";
  const tickers = [...new Set(state.intradayData.map(r => r.ticker))].sort();
  const current = select.value;
  select.innerHTML = tickers.map(t => `<option value="${t}">${t}</option>`).join("");
  if (tickers.includes(current)) {
    select.value = current;
  } else if (!state.liveChartTicker && tickers.length > 0) {
    state.liveChartTicker = _defaultIntradayTicker(tickers);
    select.value = state.liveChartTicker;
  } else if (state.liveChartTicker && tickers.includes(state.liveChartTicker)) {
    select.value = state.liveChartTicker;
  } else if (tickers.length > 0) {
    state.liveChartTicker = tickers[0];
    select.value = tickers[0];
  }
}

function renderLiveChart() {
  if (state.viewMode !== "livechart") return;
  const container = document.getElementById("liveChartContainer");
  if (!container) return;

  _syncLiveChartTickerSelect();

  if (!state._liveChart) {
    state._liveChart = LightweightCharts.createChart(container, {
      width: container.clientWidth,
      height: 420,
      layout: { background: { color: "transparent" }, textColor: "#c9d1d9" },
      grid: { vertLines: { color: "#2a2d35" }, horzLines: { color: "#2a2d35" } },
      crosshair: { mode: LightweightCharts.CrosshairMode.Normal },
      timeScale: { timeVisible: true, secondsVisible: false },
    });
    state._liveChartSeries = state._liveChart.addLineSeries({
      color: "#27a644",
      lineWidth: 2,
      priceFormat: { type: "price", precision: 2, minMove: 0.01 },
    });
    const resizeObserver = new ResizeObserver(() => {
      if (state._liveChart) state._liveChart.applyOptions({ width: container.clientWidth });
    });
    resizeObserver.observe(container);
  }

  // Actualizar label de fórmula en el header
  const formulaLabel = document.getElementById("liveChartFormulaLabel");
  if (formulaLabel) {
    if (state.liveChartMode === "costoRi" && state.liveChartParams) {
      const p = state.liveChartParams;
      const t1 = _findIntradayTicker(p.base1Strike, p.base1Type) ?? String(p.base1Strike);
      const t2 = _findIntradayTicker(p.base2Strike, p.base2Type) ?? String(p.base2Strike);
      formulaLabel.textContent = `${t1} / ${p.relation} × ${t2}`;
      formulaLabel.hidden = false;
    } else {
      formulaLabel.hidden = true;
    }
  }

  let chartData;

  if (state.liveChartMode === "costoRi") {
    // Usar datos pre-computados (cargados por _ensureCostoRiCache)
    if (!state._costoRiChartData) return;
    chartData = state._costoRiChartData;
  } else {
    if (state.intradayData.length === 0) return;
    const ticker = state.liveChartTicker;
    if (!ticker) return;
    const byTime = new Map();
    for (const row of state.intradayData) {
      if (row.ticker === ticker && row.price != null) {
        byTime.set(row.time, row.price);
      }
    }
    chartData = [...byTime.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([time, value]) => ({ time, value }));
  }

  if (chartData.length > 0) {
    state._liveChartSeries.setData(chartData);
    if (!state._liveChartFitted) {
      state._liveChart.timeScale().fitContent();
      state._liveChartFitted = true;
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────

function renderSpreadChain(strikeRangeAll = false) {
  const entry = state.liveEntry;
  const allStrikes = state.availableStrikes; // sorted ascending
  const tbody = elements.chainTableBody;
  tbody.innerHTML = "";

  if (!entry) {
    tbody.innerHTML = `<tr><td colspan="7" class="placeholder">Sin datos live disponibles.</td></tr>`;
    return;
  }

  const ggal = entry.ggal;

  const visibleStrikes = (strikeRangeAll || !Number.isFinite(ggal))
    ? allStrikes
    : allStrikes.filter((s) => s >= ggal * 0.75 && s <= ggal * 1.25);

  // Find the two strikes bracketing the underlying for ATM highlight
  let atmLow = null;
  let atmHigh = null;
  if (Number.isFinite(ggal)) {
    for (const s of visibleStrikes) {
      if (s <= ggal) atmLow = s;
      else if (atmHigh === null) atmHigh = s;
    }
  }

  // Render ascending (low strike at top)
  visibleStrikes.forEach((strike) => {
    const i = allStrikes.indexOf(strike);
    const callPrice = entry.calls[strikeKey(strike)];
    const putPrice = entry.puts[strikeKey(strike)];
    const isAtm = strike === atmLow || strike === atmHigh;
    const dist = Number.isFinite(ggal) && ggal !== 0 ? (strike - ggal) / ggal * 100 : NaN;
    const distText = Number.isFinite(dist) ? `${dist >= 0 ? "+" : ""}${formatNumber(dist, 2)}%` : "--";
    // Call dist: negative=red, positive=green (reversed vs puts)
    const distCallClass = `chain-dist ${dist < 0 ? "chain-dist-call-neg" : "chain-dist-call-pos"}`;
    // Put dist: negative=green, positive=red
    const distPutClass = `chain-dist ${dist < 0 ? "chain-dist-below" : "chain-dist-above"}`;

    const tr = document.createElement("tr");
    if (isAtm) tr.classList.add("chain-row-atm");

    // Call price
    const callPriceTd = document.createElement("td");
    callPriceTd.className = "chain-price chain-price-call";
    callPriceTd.textContent = Number.isFinite(callPrice) ? formatNumber(callPrice, 2) : "--";
    tr.appendChild(callPriceTd);

    // Call badges: this strike vs +1, +2, +3, +4
    const callBadgesTd = document.createElement("td");
    callBadgesTd.className = "chain-badges";
    for (let j = 0; j < 4; j++) {
      if (i + j + 1 < allStrikes.length) {
        callBadgesTd.appendChild(createChainBadge(entry.calls, allStrikes[i], allStrikes[i + j + 1], "call"));
      } else {
        callBadgesTd.appendChild(createEmptyChainBadge());
      }
    }
    tr.appendChild(callBadgesTd);

    // Distance (call side)
    const distCallTd = document.createElement("td");
    distCallTd.className = distCallClass;
    distCallTd.textContent = distText;
    tr.appendChild(distCallTd);

    // Strike
    const strikeTd = document.createElement("td");
    strikeTd.className = "chain-strike";
    strikeTd.textContent = formatNumber(strike, 0);
    tr.appendChild(strikeTd);

    // Distance (put side)
    const distPutTd = document.createElement("td");
    distPutTd.className = distPutClass;
    distPutTd.textContent = distText;
    tr.appendChild(distPutTd);

    // Put badges: this strike vs -1, -2, -3, -4
    const putBadgesTd = document.createElement("td");
    putBadgesTd.className = "chain-badges chain-badges-put";
    for (let j = 0; j < 4; j++) {
      if (i - j - 1 >= 0) {
        putBadgesTd.appendChild(createChainBadge(entry.puts, allStrikes[i - j - 1], allStrikes[i], "put"));
      } else {
        putBadgesTd.appendChild(createEmptyChainBadge());
      }
    }
    tr.appendChild(putBadgesTd);

    // Put price
    const putPriceTd = document.createElement("td");
    putPriceTd.className = "chain-price chain-price-put";
    putPriceTd.textContent = Number.isFinite(putPrice) ? formatNumber(putPrice, 2) : "--";
    tr.appendChild(putPriceTd);

    tbody.appendChild(tr);

    // Insert GGAL live price row between atmLow and atmHigh
    if (strike === atmLow && Number.isFinite(ggal)) {
      tbody.appendChild(buildGgalRow(ggal));
    }
  });

  requestAnimationFrame(equalizeChainBadgeWidths);
}

function buildGgalRow(ggal) {
  const tr = document.createElement("tr");
  tr.className = "chain-row-ggal";
  const ggalText = formatNumber(ggal, 2);
  const cells = [
    { cls: "chain-price chain-price-call", text: ggalText },  // 0: PRECIO CALL
    { cls: "", text: "" },                                      // 1: SPREAD (call)
    { cls: "chain-dist chain-dist-ggal", text: formatPercent(0) },  // 2: DIST% CALL
    { cls: "chain-strike chain-strike-ggal", text: ggalText },      // 3: STRIKE
    { cls: "chain-dist chain-dist-ggal", text: formatPercent(0) },  // 4: DIST% PUT
    { cls: "", text: "" },                                      // 5: SPREAD (put)
    { cls: "chain-price chain-price-put", text: ggalText }     // 6: PRECIO PUT
  ];
  cells.forEach(({ cls, text }) => {
    const td = document.createElement("td");
    if (cls) td.className = cls;
    if (text) td.textContent = text;
    tr.appendChild(td);
  });
  return tr;
}

function createChainBadge(priceMap, s1, s2, type) {
  const p1 = priceMap[strikeKey(s1)];
  const p2 = priceMap[strikeKey(s2)];
  const value = (Number.isFinite(p1) && Number.isFinite(p2) && s2 !== s1)
    ? Math.abs(p1 - p2) / Math.abs(s2 - s1)
    : NaN;

  const btn = document.createElement("button");
  btn.type = "button";
  const pct = Number.isFinite(value) ? value * 100 : NaN;
  let colorClass = "chain-badge-red";
  if (!Number.isFinite(pct)) {
    colorClass = "chain-badge-empty";
  } else if (pct <= 33) {
    colorClass = "chain-badge-green";
  } else if (pct <= 66) {
    colorClass = "chain-badge-yellow";
  }
  btn.className = `chain-badge ${colorClass}`;
  btn.textContent = Number.isFinite(value) ? formatPercent(value) : "--";

  const tl = type === "call" ? "C" : "P";
  btn.title = `${tl}${Math.round(s1 / 100)}/${tl}${Math.round(s2 / 100)}`;

  btn.addEventListener("click", () => {
    const lower = Math.min(s1, s2);
    const upper = Math.max(s1, s2);
    elements.base1Select.value = type === "put" ? String(upper) : String(lower);
    elements.base2Select.value = type === "put" ? String(lower) : String(upper);
    state.optionTypes.base1 = type;
    state.optionTypes.base2 = type;
    syncOptionTypeUi();
    setViewMode("chart");
    renderTable();
  });
  return btn;
}

function equalizeChainBadgeWidths() {
  const badges = elements.chainTableBody.querySelectorAll(".chain-badge");
  badges.forEach((b) => { b.style.width = ""; });
  let maxW = 0;
  badges.forEach((b) => { maxW = Math.max(maxW, b.offsetWidth); });
  if (maxW > 0) badges.forEach((b) => { b.style.width = `${maxW}px`; });
}

function createEmptyChainBadge() {
  const span = document.createElement("span");
  span.className = "chain-badge chain-badge-empty";
  span.textContent = "--";
  return span;
}

function renderRatioChain(strikeRangeAll = false) {
  const entry = state.liveEntry;
  const allStrikes = state.availableStrikes;
  const tbody = elements.ratioTableBody;
  tbody.innerHTML = "";

  if (!entry) {
    tbody.innerHTML = `<tr><td colspan="7" class="placeholder">Sin datos live disponibles.</td></tr>`;
    return;
  }

  const ggal = entry.ggal;

  const visibleStrikes = (strikeRangeAll || !Number.isFinite(ggal))
    ? allStrikes
    : allStrikes.filter((s) => s >= ggal * 0.75 && s <= ggal * 1.25);

  let atmLow = null;
  let atmHigh = null;
  if (Number.isFinite(ggal)) {
    for (const s of visibleStrikes) {
      if (s <= ggal) atmLow = s;
      else if (atmHigh === null) atmHigh = s;
    }
  }

  visibleStrikes.forEach((strike) => {
    const i = allStrikes.indexOf(strike);
    const callPrice = entry.calls[strikeKey(strike)];
    const putPrice = entry.puts[strikeKey(strike)];
    const isAtm = strike === atmLow || strike === atmHigh;
    const dist = Number.isFinite(ggal) && ggal !== 0 ? (strike - ggal) / ggal * 100 : NaN;
    const distText = Number.isFinite(dist) ? `${dist >= 0 ? "+" : ""}${formatNumber(dist, 2)}%` : "--";
    const distCallClass = `chain-dist ${dist < 0 ? "chain-dist-call-neg" : "chain-dist-call-pos"}`;
    const distPutClass = `chain-dist ${dist < 0 ? "chain-dist-below" : "chain-dist-above"}`;

    const tr = document.createElement("tr");
    if (isAtm) tr.classList.add("chain-row-atm");

    const callPriceTd = document.createElement("td");
    callPriceTd.className = "chain-price chain-price-call";
    callPriceTd.textContent = Number.isFinite(callPrice) ? formatNumber(callPrice, 2) : "--";
    tr.appendChild(callPriceTd);

    // Call ratio badges: current strike (lower) vs +1, +2, +3, +4 (higher)
    const callBadgesTd = document.createElement("td");
    callBadgesTd.className = "chain-badges";
    for (let j = 0; j < 4; j++) {
      if (i + j + 1 < allStrikes.length) {
        callBadgesTd.appendChild(createRatioBadge(allStrikes[i], allStrikes[i + j + 1], entry.calls, entry.puts, true));
      } else {
        callBadgesTd.appendChild(createEmptyChainBadge());
      }
    }
    tr.appendChild(callBadgesTd);

    const distCallTd = document.createElement("td");
    distCallTd.className = distCallClass;
    distCallTd.textContent = distText;
    tr.appendChild(distCallTd);

    const strikeTd = document.createElement("td");
    strikeTd.className = "chain-strike";
    strikeTd.textContent = formatNumber(strike, 0);
    tr.appendChild(strikeTd);

    const distPutTd = document.createElement("td");
    distPutTd.className = distPutClass;
    distPutTd.textContent = distText;
    tr.appendChild(distPutTd);

    // Put ratio badges: -1, -2, -3, -4 (lower) vs current strike (higher)
    const putBadgesTd = document.createElement("td");
    putBadgesTd.className = "chain-badges chain-badges-put";
    for (let j = 0; j < 4; j++) {
      if (i - j - 1 >= 0) {
        putBadgesTd.appendChild(createRatioBadge(allStrikes[i - j - 1], allStrikes[i], entry.calls, entry.puts, false));
      } else {
        putBadgesTd.appendChild(createEmptyChainBadge());
      }
    }
    tr.appendChild(putBadgesTd);

    const putPriceTd = document.createElement("td");
    putPriceTd.className = "chain-price chain-price-put";
    putPriceTd.textContent = Number.isFinite(putPrice) ? formatNumber(putPrice, 2) : "--";
    tr.appendChild(putPriceTd);

    tbody.appendChild(tr);

    if (strike === atmLow && Number.isFinite(ggal)) {
      const ggalRow = buildGgalRow(ggal);
      tbody.appendChild(ggalRow);
    }
  });

  requestAnimationFrame(equalizeRatioBadgeWidths);
}

function createRatioBadge(sLow, sHigh, calls, puts, isCall) {
  // Call: ratio = price(lower strike) / price(higher strike)
  // Put:  ratio = price(higher strike) / price(lower strike)
  const p1 = isCall ? calls[strikeKey(sLow)]  : puts[strikeKey(sHigh)];
  const p2 = isCall ? calls[strikeKey(sHigh)] : puts[strikeKey(sLow)];
  const ratio = (Number.isFinite(p1) && Number.isFinite(p2) && p2 > 0) ? p1 / p2 : NaN;

  let colorClass = "chain-badge-red";
  if (!Number.isFinite(ratio)) {
    colorClass = "chain-badge-empty";
  } else if (ratio < 1.5) {
    colorClass = "chain-badge-green";
  } else if (ratio <= 2.2) {
    colorClass = "chain-badge-yellow";
  }

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `chain-badge ${colorClass}`;
  btn.textContent = Number.isFinite(ratio) ? ratio.toFixed(2) + "x" : "--";

  const tl = isCall ? "C" : "P";
  btn.title = `${tl}${Math.round(sLow / 100)}/${tl}${Math.round(sHigh / 100)}`;

  btn.addEventListener("click", () => {
    elements.base1Select.value = isCall ? String(sLow) : String(sHigh);
    elements.base2Select.value = isCall ? String(sHigh) : String(sLow);
    state.optionTypes.base1 = isCall ? "call" : "put";
    state.optionTypes.base2 = isCall ? "call" : "put";
    syncOptionTypeUi();
    setViewMode("chart");
    renderTable();
  });
  return btn;
}

function equalizeRatioBadgeWidths() {
  const badges = elements.ratioTableBody.querySelectorAll(".chain-badge");
  badges.forEach((b) => { b.style.width = ""; });
  let maxW = 0;
  badges.forEach((b) => { maxW = Math.max(maxW, b.offsetWidth); });
  if (maxW > 0) badges.forEach((b) => { b.style.width = `${maxW}px`; });
}

function getGreeksT() {
  if (!elements.dteInput.hidden) {
    const val = parseInt(elements.dteInput.value, 10);
    if (Number.isFinite(val) && val > 0) return val / 365;
  }
  const vencimiento = state.selectedVencimiento;
  if (!vencimiento) return NaN;
  const opexDateStr = calcOpexDateKeyForVencimiento(vencimiento);
  if (!opexDateStr) return NaN;
  const opexDate = new Date(opexDateStr + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffMs = opexDate.getTime() - today.getTime();
  if (diffMs <= 0) return 0;
  return diffMs / (365 * 24 * 60 * 60 * 1000);
}

function getGreeksGgal() {
  if (!elements.ggalOverrideInput.hidden) {
    const val = parseFloat(elements.ggalOverrideInput.value);
    if (Number.isFinite(val) && val > 0) return val;
  }
  return state.liveEntry?.ggal ?? NaN;
}

function renderGreeksChain(strikeRangeAll = false) {
  const tbody = elements.griegasTableBody;
  tbody.innerHTML = "";

  const entry = state.liveEntry;
  if (!entry) {
    tbody.innerHTML = `<tr><td colspan="13" class="placeholder">Sin datos live disponibles.</td></tr>`;
    renderGreeksIVChart(null);
    return;
  }

  const ggal = getGreeksGgal();

  if (elements.ggalOverrideInput.hidden) {
    elements.ggalOverrideLabel.textContent = Number.isFinite(entry.ggal)
      ? formatNumber(entry.ggal, 2)
      : "--";
  }
  if (elements.dteInput.hidden) {
    const dte = getDaysToOpex(getTodayDateKey());
    elements.dteLabel.textContent = Number.isFinite(dte) ? String(dte) : "--";
  }

  const r = (parseFloat(elements.tasaRInput.value) || 0) / 100;
  const T = getGreeksT();

  const allStrikes = state.availableStrikes;
  const visibleStrikes = (strikeRangeAll || !Number.isFinite(ggal))
    ? allStrikes
    : allStrikes.filter((s) => s >= ggal * 0.75 && s <= ggal * 1.25);

  let atmLow = null, atmHigh = null;
  if (Number.isFinite(ggal)) {
    for (const s of visibleStrikes) {
      if (s <= ggal) atmLow = s;
      else if (atmHigh === null) atmHigh = s;
    }
  }
  const firstAtm = atmLow ?? atmHigh;

  const canCompute = Number.isFinite(T) && T > 0 && Number.isFinite(ggal) && ggal > 0;

  function makeGreekTd(val, displayDecimals, cssClass) {
    const td = document.createElement("td");
    if (Number.isFinite(val)) {
      td.className = "greek-val " + cssClass;
      td.textContent = val.toFixed(displayDecimals);
      td.title = val.toFixed(10);
    } else {
      td.className = "greek-val greek-na";
      td.textContent = "--";
    }
    return td;
  }

  visibleStrikes.forEach((strike) => {
    const callPrice = entry.calls[strikeKey(strike)];
    const putPrice  = entry.puts[strikeKey(strike)];
    const isAtm = strike === atmLow || strike === atmHigh;

    const tr = document.createElement("tr");
    if (isAtm) tr.classList.add("chain-row-atm");
    if (strike === state.griegasSelectedStrike) tr.classList.add("greeks-row-selected");
    tr.style.cursor = "pointer";
    tr.addEventListener("dblclick", () => {
      state.griegasSelectedStrike = (state.griegasSelectedStrike === strike) ? null : strike;
      elements.griegasStrikeSelect.value = state.griegasSelectedStrike !== null ? String(state.griegasSelectedStrike) : "";
      tbody.querySelectorAll("tr").forEach((r) => r.classList.remove("greeks-row-selected"));
      if (state.griegasSelectedStrike !== null) tr.classList.add("greeks-row-selected");
      renderGreeksIVChart(firstAtm);
    });

    let callIV = NaN;
    let callG = { delta: NaN, gamma: NaN, vega: NaN, theta: NaN };
    if (canCompute && Number.isFinite(callPrice)) {
      callIV = greeksBSComputeIV(callPrice, ggal, strike, T, r, true);
      if (Number.isFinite(callIV)) callG = greeksBSAll(ggal, strike, T, r, callIV, true);
    }

    let putIV = NaN;
    let putG = { delta: NaN, gamma: NaN, vega: NaN, theta: NaN };
    if (canCompute && Number.isFinite(putPrice)) {
      putIV = greeksBSComputeIV(putPrice, ggal, strike, T, r, false);
      if (Number.isFinite(putIV)) putG = greeksBSAll(ggal, strike, T, r, putIV, false);
    }

    function makeIVTd(iv) {
      const td = document.createElement("td");
      if (Number.isFinite(iv)) {
        const pct = iv * 100;
        td.className = "greek-val greek-iv";
        td.textContent = pct.toFixed(2) + "%";
        td.title = pct.toFixed(10) + "%";
      } else {
        td.className = "greek-val greek-na";
        td.textContent = "--";
      }
      return td;
    }

    const callPriceTd = document.createElement("td");
    callPriceTd.className = "chain-price chain-price-call";
    callPriceTd.textContent = Number.isFinite(callPrice) ? formatNumber(callPrice, 2) : "--";
    tr.appendChild(callPriceTd);

    tr.appendChild(makeGreekTd(callG.delta, 3, "greek-delta"));
    tr.appendChild(makeGreekTd(callG.gamma, 5, "greek-gamma"));
    tr.appendChild(makeGreekTd(callG.vega,  3, "greek-vega"));
    tr.appendChild(makeGreekTd(callG.theta, 3, "greek-theta"));
    tr.appendChild(makeIVTd(callIV));

    const strikeTd = document.createElement("td");
    strikeTd.className = "chain-strike";
    strikeTd.textContent = formatNumber(strike, 0);
    tr.appendChild(strikeTd);

    tr.appendChild(makeIVTd(putIV));
    tr.appendChild(makeGreekTd(putG.delta, 3, "greek-delta-put"));
    tr.appendChild(makeGreekTd(putG.gamma, 5, "greek-gamma"));
    tr.appendChild(makeGreekTd(putG.vega,  3, "greek-vega"));
    tr.appendChild(makeGreekTd(putG.theta, 3, "greek-theta"));

    const putPriceTd = document.createElement("td");
    putPriceTd.className = "chain-price chain-price-put";
    putPriceTd.textContent = Number.isFinite(putPrice) ? formatNumber(putPrice, 2) : "--";
    tr.appendChild(putPriceTd);

    tbody.appendChild(tr);
  });

  renderGreeksPriceChart(firstAtm);
  renderGreeksIVChart(firstAtm);
  renderGreeksDeltaChart(firstAtm);
  renderGreeksGammaChart(firstAtm);
  renderGreeksVegaChart(firstAtm);
  renderGreeksThetaChart(firstAtm);
}

function strikeAbbrev(strike) {
  return String(Math.floor(strike / 100));
}

function populateGreekStrikeSelect(strikes) {
  function fillSelect(sel, currentVal) {
    const prev = sel.value;
    sel.innerHTML = '<option value="">ATM</option>';
    for (const s of strikes) {
      const opt = document.createElement("option");
      opt.value = String(s);
      opt.textContent = formatNumber(s, 0);
      sel.appendChild(opt);
    }
    if (currentVal !== null) {
      sel.value = String(currentVal);
    } else if (prev && strikes.includes(parseFloat(prev))) {
      sel.value = prev;
    }
  }
  fillSelect(elements.griegasStrikeSelect,  state.griegasSelectedStrike);
  fillSelect(elements.griegasBase2Select,   state.griegasSelectedStrike2);
}

function renderGreeksSimpleChain(strikeRangeAll = false) {
  const tbody = elements.griegasSimpleTableBody;
  tbody.innerHTML = "";

  const entry = state.liveEntry;
  if (!entry) {
    tbody.innerHTML = `<tr><td colspan="7" class="placeholder">Sin datos live disponibles.</td></tr>`;
    return;
  }

  const ggal = getGreeksGgal();
  const r = (parseFloat(elements.tasaRInput.value) || 0) / 100;
  const T = getGreeksT();
  const isCall = state.griegasOptionType !== "put";

  const allStrikes = state.availableStrikes;
  const visibleStrikes = (strikeRangeAll || !Number.isFinite(ggal))
    ? allStrikes
    : allStrikes.filter((s) => s >= ggal * 0.75 && s <= ggal * 1.25);

  populateGreekStrikeSelect(allStrikes);

  let atmLow = null, atmHigh = null;
  if (Number.isFinite(ggal)) {
    for (const s of visibleStrikes) {
      if (s <= ggal) atmLow = s;
      else if (atmHigh === null) atmHigh = s;
    }
  }

  const canCompute = Number.isFinite(T) && T > 0 && Number.isFinite(ggal) && ggal > 0;

  function makeGreekTd(val, displayDecimals, cssClass) {
    const td = document.createElement("td");
    if (Number.isFinite(val)) {
      td.className = "greek-val " + cssClass;
      td.textContent = val.toFixed(displayDecimals);
      td.title = val.toFixed(10);
    } else {
      td.className = "greek-val greek-na";
      td.textContent = "--";
    }
    return td;
  }

  visibleStrikes.forEach((strike) => {
    const price = isCall ? entry.calls[strikeKey(strike)] : entry.puts[strikeKey(strike)];
    const isAtm = strike === atmLow || strike === atmHigh;

    const tr = document.createElement("tr");
    if (isAtm) tr.classList.add("chain-row-atm");
    if (strike === state.griegasSelectedStrike) tr.classList.add("greeks-row-selected");
    tr.style.cursor = "pointer";
    tr.addEventListener("click", () => {
      state.griegasSelectedStrike = (state.griegasSelectedStrike === strike) ? null : strike;
      elements.griegasStrikeSelect.value = state.griegasSelectedStrike !== null ? String(state.griegasSelectedStrike) : "";
      tbody.querySelectorAll("tr").forEach((r) => r.classList.remove("greeks-row-selected"));
      if (state.griegasSelectedStrike !== null) tr.classList.add("greeks-row-selected");
      const atm = atmLow ?? atmHigh;
      renderGreeksPriceChart(atm);
      renderGreeksIVChart(atm);
      renderGreeksDeltaChart(atm);
      renderGreeksGammaChart(atm);
      renderGreeksVegaChart(atm);
      renderGreeksThetaChart(atm);
    });

    let iv = NaN;
    let g = { delta: NaN, gamma: NaN, vega: NaN, theta: NaN };
    if (canCompute && Number.isFinite(price)) {
      iv = greeksBSComputeIV(price, ggal, strike, T, r, isCall);
      if (Number.isFinite(iv)) g = greeksBSAll(ggal, strike, T, r, iv, isCall);
    }

    const strikeTd = document.createElement("td");
    strikeTd.className = "chain-strike";
    strikeTd.textContent = formatNumber(strike, 0);
    tr.appendChild(strikeTd);

    const priceTd = document.createElement("td");
    priceTd.className = isCall ? "chain-price chain-price-call" : "chain-price chain-price-put";
    priceTd.textContent = Number.isFinite(price) ? formatNumber(price, 2) : "--";
    tr.appendChild(priceTd);

    const ivTd = document.createElement("td");
    if (Number.isFinite(iv)) {
      const pct = iv * 100;
      ivTd.className = "greek-val greek-iv";
      ivTd.textContent = pct.toFixed(2) + "%";
      ivTd.title = pct.toFixed(10) + "%";
    } else {
      ivTd.className = "greek-val greek-na";
      ivTd.textContent = "--";
    }
    tr.appendChild(ivTd);

    tr.appendChild(makeGreekTd(g.delta, 3, isCall ? "greek-delta" : "greek-delta-put"));
    tr.appendChild(makeGreekTd(g.gamma, 5, "greek-gamma"));
    tr.appendChild(makeGreekTd(g.vega,  3, "greek-vega"));
    tr.appendChild(makeGreekTd(g.theta, 3, "greek-theta"));

    tbody.appendChild(tr);
  });
}

function createGreeksLastValuePlugin(chartKey, formatter) {
  return {
    id: `greeksLastValue-${chartKey}`,
    afterDatasetsDraw(chart) {
      const ctx = chart.ctx;
      ctx.save();
      ctx.font = "bold 12px Barlow, sans-serif";

      const entries = [];
      chart.data.datasets.forEach((dataset, dsIndex) => {
        const meta = chart.getDatasetMeta(dsIndex);
        if (meta.hidden) return;
        const data = dataset.data;
        let lastIdx = -1;
        for (let i = data.length - 1; i >= 0; i--) {
          if (Number.isFinite(data[i])) { lastIdx = i; break; }
        }
        if (lastIdx < 0) return;
        const element = meta.data[lastIdx];
        if (!element) return;
        entries.push({ element, value: data[lastIdx], color: dataset.borderColor ?? "#c7d7ef" });
      });

      entries.sort((a, b) => a.element.y - b.element.y);

      const THRESHOLD = 20;
      const OFFSET = 10;
      const directions = entries.map(() => -1);
      for (let i = 0; i < entries.length - 1; i++) {
        if (Math.abs(entries[i + 1].element.y - entries[i].element.y) < THRESHOLD) {
          directions[i]     = -1;
          directions[i + 1] = +1;
        }
      }

      const chartArea = chart.chartArea;
      const hPad = 12;
      for (let i = 0; i < entries.length; i++) {
        const { element, value, color } = entries[i];
        const label = formatter(value);

        let placement;
        if (directions[i] === -1) {
          placement = chooseSpecialLabelPlacement(chart, element, label, ctx);
        } else {
          const textWidth = ctx.measureText(label).width;
          const y = element.y + OFFSET;
          let x = element.x, align = "center";
          if (element.x + textWidth / 2 > chartArea.right - 4) {
            x = chartArea.right - hPad; align = "right";
          } else if (element.x - textWidth / 2 < chartArea.left + 4) {
            x = chartArea.left + hPad; align = "left";
          }
          placement = { x, y, align, baseline: "top" };
        }

        ctx.fillStyle = color;
        ctx.textAlign = placement.align;
        ctx.textBaseline = placement.baseline;
        ctx.fillText(label, placement.x, placement.y);
      }

      ctx.restore();
    }
  };
}

function renderGreeksPriceChart(firstAtm) {
  const chartKey = "griegasPrice";
  const k = state.griegasSelectedStrike ?? firstAtm;

  if (!k) {
    destroyChart(chartKey);
    return;
  }

  const isCall = state.griegasOptionType !== "put";
  const kStr = strikeKey(k);

  let entries = [...state.historyByDate];
  if (state.liveEntry && !entries.some((e) => e.fechaRaw === state.liveEntry.fechaRaw)) {
    entries.push(state.liveEntry);
  }
  entries.sort((a, b) => a.fechaRaw.localeCompare(b.fechaRaw));
  if (state.selectedFechaDesde) {
    entries = entries.filter((e) => e.fechaRaw >= state.selectedFechaDesde);
  }

  const isCruzar = state.griegasCruzar;
  const k2p    = isCruzar ? (state.griegasSelectedStrike2 ?? firstAtm) : null;
  const isCall2p = state.griegasOptionType2 !== "put";
  const kStr2p = k2p ? strikeKey(k2p) : null;

  const labels = [];
  const prices = [];
  const prices2 = [];

  for (const entry of entries) {
    const price = isCall ? entry.calls?.[kStr] : entry.puts?.[kStr];
    const p1 = (Number.isFinite(price) && price > 0) ? price : NaN;
    let p2 = NaN;
    if (isCruzar && k2p) {
      const price2 = isCall2p ? entry.calls?.[kStr2p] : entry.puts?.[kStr2p];
      p2 = (Number.isFinite(price2) && price2 > 0) ? price2 : NaN;
    }
    if (!Number.isFinite(p1) && !Number.isFinite(p2)) continue;
    labels.push(formatChartDate(formatDate(entry.fechaRaw)));
    prices.push(Number.isFinite(p1) ? p1 : NaN);
    prices2.push(Number.isFinite(p2) ? p2 : NaN);
  }

  if (!labels.length) {
    destroyChart(chartKey);
    return;
  }

  const typeLabel = isCall ? "Call" : "Put";
  const color = isCall ? "#22c55e" : "#e14d4d";
  const typeStrike1p = `${typeLabel} ${formatNumber(k, 0)}`;
  const titleSuffixP = isCruzar && k2p
    ? `${typeStrike1p}/${isCall2p ? "Call" : "Put"} ${formatNumber(k2p, 0)}`
    : typeStrike1p;
  elements.griegasPriceChartTitle.textContent = `Precio histórico — ${titleSuffixP}`;

  const labelB1 = `Precio ${isCall ? "C" : "P"}${strikeAbbrev(k)}`;
  const datasets = [{
    label: labelB1,
    data: prices,
    borderColor: color,
    backgroundColor: withAlphaFromHex(color, 0.12),
    borderWidth: 2,
    tension: 0.28,
    fill: false,
    pointRadius: 2,
    pointHoverRadius: 5,
    spanGaps: true
  }];

  if (isCruzar && prices2.some((v) => Number.isFinite(v))) {
    datasets.push({
      label: `Precio ${isCall2p ? "C" : "P"}${strikeAbbrev(k2p)}`,
      data: prices2,
      borderColor: "#ff9f43",
      backgroundColor: withAlphaFromHex("#ff9f43", 0.12),
      borderWidth: 2,
      tension: 0.28,
      fill: false,
      pointRadius: 2,
      pointHoverRadius: 5,
      spanGaps: true
    });
  }

  captureChartVisibilityState(chartKey);
  applyChartVisibilityState(chartKey, datasets);
  destroyChart(chartKey);
  state.charts[chartKey] = new Chart(elements.griegasPriceChart, {
    type: "line",
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "nearest", intersect: false },
      animation: false,
      layout: { padding: { left: 10, right: 22, top: 10 } },
      plugins: {
        legend: { display: true, labels: { color: "#c7d7ef" } },
        tooltip: {
          displayColors: true,
          backgroundColor: "#111c29",
          borderColor: "rgba(116, 150, 189, 0.22)",
          borderWidth: 1,
          titleColor: "#eaf2ff",
          bodyColor: "#c7d7ef",
          callbacks: { label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y != null ? formatNumber(ctx.parsed.y, 2) : "--"}` }
        }
      },
      scales: {
        x: {
          offset: true,
          ticks: { color: "#8ea7c6", autoSkip: false, maxRotation: 45, minRotation: 45 },
          grid: { color: "rgba(116, 150, 189, 0.08)" },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        },
        y: {
          grace: "10%",
          ticks: { color: "#8ea7c6", callback: (v) => formatNumber(v, 2) },
          grid: { color: "rgba(116, 150, 189, 0.12)" },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        }
      }
    },
    plugins: [createGreeksLastValuePlugin(chartKey, (v) => formatNumber(v, 2))]
  });
}

function renderGreeksIVChart(firstAtm) {
  const chartKey = "griegasIV";
  const k = state.griegasSelectedStrike ?? firstAtm;

  if (!k) {
    destroyChart(chartKey);
    return;
  }

  const isCall = state.griegasOptionType !== "put";
  const r = (parseFloat(elements.tasaRInput.value) || 0) / 100;
  const kStr = strikeKey(k);

  let entries = [...state.historyByDate];
  if (state.liveEntry && !entries.some((e) => e.fechaRaw === state.liveEntry.fechaRaw)) {
    entries.push(state.liveEntry);
  }
  entries.sort((a, b) => a.fechaRaw.localeCompare(b.fechaRaw));
  if (state.selectedFechaDesde) {
    entries = entries.filter((e) => e.fechaRaw >= state.selectedFechaDesde);
  }

  const isCruzar = state.griegasCruzar;
  const k2     = isCruzar ? (state.griegasSelectedStrike2 ?? firstAtm) : null;
  const isCall2 = state.griegasOptionType2 !== "put";
  const kStr2  = k2 ? strikeKey(k2) : null;

  const labels = [];
  const ivValues = [];
  const ivValues2 = [];

  for (const entry of entries) {
    const S = entry.ggal;
    if (!Number.isFinite(S) || S <= 0) continue;
    const daysToOpex = getDaysToOpex(entry.fechaRaw);
    if (!Number.isFinite(daysToOpex) || daysToOpex <= 0) continue;
    const T = daysToOpex / 365;
    const price = isCall ? entry.calls?.[kStr] : entry.puts?.[kStr];
    const iv = (Number.isFinite(price) && price > 0) ? greeksBSComputeIV(price, S, k, T, r, isCall) : NaN;
    let iv2 = NaN;
    if (isCruzar && k2) {
      const price2 = isCall2 ? entry.calls?.[kStr2] : entry.puts?.[kStr2];
      iv2 = (Number.isFinite(price2) && price2 > 0) ? greeksBSComputeIV(price2, S, k2, T, r, isCall2) : NaN;
    }
    if (!Number.isFinite(iv) && !Number.isFinite(iv2)) continue;
    labels.push(formatChartDate(formatDate(entry.fechaRaw)));
    ivValues.push(Number.isFinite(iv) ? iv * 100 : NaN);
    ivValues2.push(Number.isFinite(iv2) ? iv2 * 100 : NaN);
  }

  if (!labels.length) {
    destroyChart(chartKey);
    return;
  }

  const typeLabel = isCall ? "Call" : "Put";
  const color = "#f0c24b";
  const typeStrike1iv = `${typeLabel} ${formatNumber(k, 0)}`;
  const titleSuffixIV = isCruzar && k2
    ? `${typeStrike1iv}/${isCall2 ? "Call" : "Put"} ${formatNumber(k2, 0)}`
    : typeStrike1iv;
  elements.griegasIVChartTitle.textContent = `IV histórica — ${titleSuffixIV}`;

  const fmtPct = (v) => (v != null ? v.toFixed(2) + "%" : "--");
  const labelB1 = `IV ${isCall ? "C" : "P"}${strikeAbbrev(k)}`;
  const datasets = [{
    label: labelB1,
    data: ivValues,
    borderColor: color,
    backgroundColor: withAlphaFromHex(color, 0.12),
    borderWidth: 2,
    tension: 0.28,
    fill: false,
    pointRadius: 2,
    pointHoverRadius: 5,
    spanGaps: true
  }];

  if (isCruzar && ivValues2.some((v) => Number.isFinite(v))) {
    datasets.push({
      label: `IV ${isCall2 ? "C" : "P"}${strikeAbbrev(k2)}`,
      data: ivValues2,
      borderColor: "#ff9f43",
      backgroundColor: withAlphaFromHex("#ff9f43", 0.12),
      borderWidth: 2,
      tension: 0.28,
      fill: false,
      pointRadius: 2,
      pointHoverRadius: 5,
      spanGaps: true
    });
  }

  captureChartVisibilityState(chartKey);
  applyChartVisibilityState(chartKey, datasets);
  destroyChart(chartKey);
  state.charts[chartKey] = new Chart(elements.griegasIVChart, {
    type: "line",
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "nearest", intersect: false },
      animation: false,
      layout: { padding: { left: 10, right: 22, top: 10 } },
      plugins: {
        legend: { display: true, labels: { color: "#c7d7ef" } },
        tooltip: {
          displayColors: true,
          backgroundColor: "#111c29",
          borderColor: "rgba(116, 150, 189, 0.22)",
          borderWidth: 1,
          titleColor: "#eaf2ff",
          bodyColor: "#c7d7ef",
          callbacks: { label: (ctx) => `${ctx.dataset.label}: ${fmtPct(ctx.parsed.y)}` }
        }
      },
      scales: {
        x: {
          offset: true,
          ticks: { color: "#8ea7c6", autoSkip: false, maxRotation: 45, minRotation: 45 },
          grid: { color: "rgba(116, 150, 189, 0.08)" },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        },
        y: {
          grace: "10%",
          ticks: { color: "#8ea7c6", callback: (v) => Number(v).toFixed(1) + "%" },
          grid: { color: "rgba(116, 150, 189, 0.12)" },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        }
      }
    },
    plugins: [createGreeksLastValuePlugin(chartKey, (v) => v.toFixed(1) + "%")]
  });
}

function renderGreekHistoryChart(cfg, firstAtm) {
  const { chartKey, canvasEl, titleEl, greekName, accessor, yTickCallback } = cfg;
  const k = state.griegasSelectedStrike ?? firstAtm;

  if (!k) {
    destroyChart(chartKey);
    return;
  }

  const isCall = state.griegasOptionType !== "put";
  const r = (parseFloat(elements.tasaRInput.value) || 0) / 100;
  const kStr = strikeKey(k);

  let entries = [...state.historyByDate];
  if (state.liveEntry && !entries.some((e) => e.fechaRaw === state.liveEntry.fechaRaw)) {
    entries.push(state.liveEntry);
  }
  entries.sort((a, b) => a.fechaRaw.localeCompare(b.fechaRaw));
  if (state.selectedFechaDesde) {
    entries = entries.filter((e) => e.fechaRaw >= state.selectedFechaDesde);
  }

  const isCruzar = state.griegasCruzar;
  const k2h    = isCruzar ? (state.griegasSelectedStrike2 ?? firstAtm) : null;
  const isCall2h = state.griegasOptionType2 !== "put";
  const kStr2h = k2h ? strikeKey(k2h) : null;

  const labels = [];
  const values = [];
  const values2 = [];

  for (const entry of entries) {
    const S = entry.ggal;
    if (!Number.isFinite(S) || S <= 0) continue;
    const daysToOpex = getDaysToOpex(entry.fechaRaw);
    if (!Number.isFinite(daysToOpex) || daysToOpex <= 0) continue;
    const T = daysToOpex / 365;
    const price = isCall ? entry.calls?.[kStr] : entry.puts?.[kStr];
    let val = NaN;
    if (Number.isFinite(price) && price > 0) {
      const iv = greeksBSComputeIV(price, S, k, T, r, isCall);
      if (Number.isFinite(iv)) val = accessor(greeksBSAll(S, k, T, r, iv, isCall));
    }
    let val2 = NaN;
    if (isCruzar && k2h) {
      const price2 = isCall2h ? entry.calls?.[kStr2h] : entry.puts?.[kStr2h];
      if (Number.isFinite(price2) && price2 > 0) {
        const iv2 = greeksBSComputeIV(price2, S, k2h, T, r, isCall2h);
        if (Number.isFinite(iv2)) val2 = accessor(greeksBSAll(S, k2h, T, r, iv2, isCall2h));
      }
    }
    if (!Number.isFinite(val) && !Number.isFinite(val2)) continue;
    labels.push(formatChartDate(formatDate(entry.fechaRaw)));
    values.push(Number.isFinite(val) ? val : NaN);
    values2.push(Number.isFinite(val2) ? val2 : NaN);
  }

  if (!labels.length) {
    destroyChart(chartKey);
    return;
  }

  const typeLabel = isCall ? "Call" : "Put";
  const color = cfg.fixedColor ?? (isCall ? "#7ff0ae" : "#ff9a9a");
  const metricShort = greekName.replace(" histórica", "");
  const typeStrike1h = `${typeLabel} ${formatNumber(k, 0)}`;
  const titleSuffixH = isCruzar && k2h
    ? `${typeStrike1h}/${isCall2h ? "Call" : "Put"} ${formatNumber(k2h, 0)}`
    : typeStrike1h;
  titleEl.textContent = `${greekName} — ${titleSuffixH}`;

  const labelB1 = `${metricShort} ${isCall ? "C" : "P"}${strikeAbbrev(k)}`;
  const datasets = [{
    label: labelB1,
    data: values,
    borderColor: color,
    backgroundColor: withAlphaFromHex(color, 0.12),
    borderWidth: 2,
    tension: 0.28,
    fill: false,
    pointRadius: 2,
    pointHoverRadius: 5,
    spanGaps: true
  }];

  if (isCruzar && values2.some((v) => Number.isFinite(v))) {
    datasets.push({
      label: `${metricShort} ${isCall2h ? "C" : "P"}${strikeAbbrev(k2h)}`,
      data: values2,
      borderColor: "#ff9f43",
      backgroundColor: withAlphaFromHex("#ff9f43", 0.12),
      borderWidth: 2,
      tension: 0.28,
      fill: false,
      pointRadius: 2,
      pointHoverRadius: 5,
      spanGaps: true
    });
  }

  captureChartVisibilityState(chartKey);
  applyChartVisibilityState(chartKey, datasets);
  destroyChart(chartKey);
  state.charts[chartKey] = new Chart(canvasEl, {
    type: "line",
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "nearest", intersect: false },
      animation: false,
      layout: { padding: { left: 10, right: 22, top: 10 } },
      plugins: {
        legend: { display: true, labels: { color: "#c7d7ef" } },
        tooltip: {
          displayColors: true,
          backgroundColor: "#111c29",
          borderColor: "rgba(116, 150, 189, 0.22)",
          borderWidth: 1,
          titleColor: "#eaf2ff",
          bodyColor: "#c7d7ef",
          callbacks: { label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y != null ? ctx.parsed.y.toFixed(6) : "--"}` }
        }
      },
      scales: {
        x: {
          offset: true,
          ticks: { color: "#8ea7c6", autoSkip: false, maxRotation: 45, minRotation: 45 },
          grid: { color: "rgba(116, 150, 189, 0.08)" },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        },
        y: {
          grace: "10%",
          ticks: { color: "#8ea7c6", callback: yTickCallback },
          grid: { color: "rgba(116, 150, 189, 0.12)" },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        }
      }
    },
    plugins: [createGreeksLastValuePlugin(chartKey, yTickCallback)]
  });
}

function renderGreeksDeltaChart(firstAtm) {
  renderGreekHistoryChart({
    chartKey:  "griegasDelta",
    canvasEl:  elements.griegasDeltaChart,
    titleEl:   elements.griegasDeltaChartTitle,
    greekName: "Delta histórica",
    accessor:  (g) => g.delta,
    yTickCallback: (v) => Number(v).toFixed(3),
  }, firstAtm);
}

function renderGreeksGammaChart(firstAtm) {
  renderGreekHistoryChart({
    chartKey:  "griegasGamma",
    canvasEl:  elements.griegasGammaChart,
    titleEl:   elements.griegasGammaChartTitle,
    greekName: "Gamma histórica",
    accessor:  (g) => g.gamma,
    yTickCallback: (v) => Number(v).toFixed(5),
    fixedColor: "#9fd0ff",
  }, firstAtm);
}

function renderGreeksVegaChart(firstAtm) {
  renderGreekHistoryChart({
    chartKey:  "griegasVega",
    canvasEl:  elements.griegasVegaChart,
    titleEl:   elements.griegasVegaChartTitle,
    greekName: "Vega histórica",
    accessor:  (g) => g.vega,
    yTickCallback: (v) => Number(v).toFixed(4),
    fixedColor: "#c4b5fd",
  }, firstAtm);
}

function renderGreeksThetaChart(firstAtm) {
  renderGreekHistoryChart({
    chartKey:  "griegasTheta",
    canvasEl:  elements.griegasThetaChart,
    titleEl:   elements.griegasThetaChartTitle,
    greekName: "Theta histórica",
    accessor:  (g) => g.theta,
    yTickCallback: (v) => Number(v).toFixed(4),
    fixedColor: "#fca5a5",
  }, firstAtm);
}

function renderTasasCharts(base1Strike, base2Strike) {
  renderTasasCrossChart();
  renderTasasVenChart();
  renderTasasVrpChart(base1Strike);
  renderTasasRankChart(base1Strike, base2Strike);
  renderTasasThetaChart(base1Strike, base2Strike);
  renderTasasSkewChart();
  renderTasasTemporalChart(base1Strike, base2Strike);
  renderTasasPrimaChart(base1Strike, base2Strike);
}

function renderTasasCrossChart() {
  const chartKey = "tasasCross";
  const entry = state.liveEntry ?? state.historyByDate.at(-1);

  if (!entry) {
    destroyChart(chartKey);
    return;
  }

  const allStrikeKeys = new Set([
    ...Object.keys(entry.calls ?? {}),
    ...Object.keys(entry.puts ?? {})
  ]);
  const sortedStrikes = [...allStrikeKeys]
    .map(Number)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);

  if (!sortedStrikes.length) {
    destroyChart(chartKey);
    return;
  }

  const labels = sortedStrikes.map((s) => formatNumber(s, 0));
  const vecData = sortedStrikes.map((s) => {
    const price = entry.calls?.[strikeKey(s)];
    return Number.isFinite(price) ? getBaseExtrinsicValue(s, price, entry.ggal, "call") : null;
  });
  const vepData = sortedStrikes.map((s) => {
    const price = entry.puts?.[strikeKey(s)];
    return Number.isFinite(price) ? getBaseExtrinsicValue(s, price, entry.ggal, "put") : null;
  });

  const dateLabel = entry.fechaRaw ?? "";
  elements.tasasCrossChartTitle.textContent = `VE por Strike${dateLabel ? ` — ${dateLabel}` : ""}`;

  // Datasets are transparent: the plugin draws the actual bars centered on each
  // category so that the smaller bar appears visually "inside" the larger one.
  const datasets = [
    { label: "VEC (Call)", data: vecData, backgroundColor: "transparent", borderColor: "transparent", hoverBackgroundColor: "transparent", hoverBorderColor: "transparent" },
    { label: "VEP (Put)",  data: vepData, backgroundColor: "transparent", borderColor: "transparent", hoverBackgroundColor: "transparent", hoverBorderColor: "transparent" }
  ];

  captureChartVisibilityState(chartKey);
  applyChartVisibilityState(chartKey, datasets);
  destroyChart(chartKey);

  const veStrikeLabelsPlugin = {
    id: "veStrikeLabels",
    afterDatasetsDraw(chart) {
      const ctx = chart.ctx;
      const meta0 = chart.getDatasetMeta(0);
      const meta1 = chart.getDatasetMeta(1);
      const yScale = chart.scales.y;
      const yZero = yScale.getPixelForValue(0);
      const hidden0 = meta0.hidden;
      const hidden1 = meta1.hidden;

      const drawBar = (catCenter, groupW, value, fillColor, strokeColor) => {
        if (value === null || value === undefined || !Number.isFinite(value)) return;
        const yTop = yScale.getPixelForValue(value);
        const barH = yZero - yTop;
        if (barH <= 0) return;
        const r = Math.min(4, groupW / 4, barH / 2);
        ctx.save();
        ctx.fillStyle = fillColor;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(catCenter - groupW / 2, yTop, groupW, barH, [r, r, 0, 0]);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };

      vecData.forEach((vecVal, i) => {
        const vepVal = vepData[i];
        const bar0 = meta0.data[i];
        const bar1 = meta1.data[i];
        // Average of the two grouped bar centers = category center
        const catCenter = (bar0.x + bar1.x) / 2;
        // Combined width covers the full bar group
        const groupW = bar0.width + bar1.width;

        // Draw larger bar first (behind), smaller bar on top
        if (!hidden0 && !hidden1) {
          if ((vecVal ?? 0) >= (vepVal ?? 0)) {
            drawBar(catCenter, groupW, vecVal, "rgba(79, 195, 247, 0.65)", "#4fc3f7");
            drawBar(catCenter, groupW, vepVal, "rgba(239, 83, 80, 0.85)",  "#ef5350");
          } else {
            drawBar(catCenter, groupW, vepVal, "rgba(239, 83, 80, 0.65)", "#ef5350");
            drawBar(catCenter, groupW, vecVal, "rgba(79, 195, 247, 0.85)", "#4fc3f7");
          }
        } else if (!hidden0) {
          drawBar(catCenter, groupW, vecVal, "rgba(79, 195, 247, 0.7)", "#4fc3f7");
        } else if (!hidden1) {
          drawBar(catCenter, groupW, vepVal, "rgba(239, 83, 80, 0.7)", "#ef5350");
        }

        // Labels above each bar's top edge
        ctx.save();
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";

        if (!hidden0 && vecVal !== null && Number.isFinite(vecVal)) {
          const yTop = yScale.getPixelForValue(vecVal);
          ctx.fillStyle = "#69f0ae";
          ctx.fillText(labels[i], catCenter, yTop - 12);
          ctx.fillText(formatNumber(vecVal, 2), catCenter, yTop - 2);
        }
        if (!hidden1 && vepVal !== null && Number.isFinite(vepVal)) {
          const yTop = yScale.getPixelForValue(vepVal);
          const vecTop = (!hidden0 && Number.isFinite(vecVal)) ? yScale.getPixelForValue(vecVal) : Infinity;
          // Skip label if too close to the VEC label (avoids overlap)
          if (Math.abs(yTop - vecTop) > 20 || hidden0) {
            ctx.fillStyle = "#ff1744";
            ctx.fillText(labels[i], catCenter, yTop - 12);
            ctx.fillText(formatNumber(vepVal, 2), catCenter, yTop - 2);
          }
        }
        ctx.restore();
      });
    }
  };

  state.charts[chartKey] = new Chart(elements.tasasCrossChart, {
    type: "bar",
    data: { labels, datasets },
    plugins: [veStrikeLabelsPlugin],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      layout: { padding: { left: 10, right: 22, top: 10 } },
      plugins: {
        legend: {
          display: true,
          onClick: handlePersistentLegendClick,
          labels: {
            color: "#c7d7ef",
            generateLabels(chart) {
              return chart.data.datasets.map((ds, i) => {
                const meta = chart.getDatasetMeta(i);
                const fillColor = i === 0 ? "rgba(79, 195, 247, 0.7)" : "rgba(239, 83, 80, 0.7)";
                const strokeColor = i === 0 ? "#4fc3f7" : "#ef5350";
                return { text: ds.label, fillStyle: fillColor, strokeStyle: strokeColor, lineWidth: 1, datasetIndex: i, hidden: meta.hidden, fontColor: "#c7d7ef" };
              });
            }
          }
        },
        tooltip: {
          displayColors: true,
          backgroundColor: "#111c29",
          borderColor: "rgba(116, 150, 189, 0.22)",
          borderWidth: 1,
          titleColor: "#eaf2ff",
          bodyColor: "#c7d7ef",
          callbacks: {
            label: (context) => `${context.dataset.label}: ${formatNumber(context.parsed.y, 2)}`
          }
        }
      },
      animation: false,
      scales: {
        x: {
          offset: true,
          ticks: { color: "#8ea7c6", maxRotation: 45, minRotation: 45 },
          grid: { color: "rgba(116, 150, 189, 0.08)" },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        },
        y: {
          grace: "5%",
          ticks: { color: "#8ea7c6", callback: (v) => formatNumber(v, 0) },
          grid: { color: "rgba(116, 150, 189, 0.12)" },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        }
      }
    }
  });
}

function renderTasasVenChart() {
  const chartKey = "tasasVen";
  const entry = state.liveEntry ?? state.historyByDate.at(-1);

  if (!entry || !Number.isFinite(entry.ggal) || entry.ggal === 0) {
    destroyChart(chartKey);
    return;
  }

  const allStrikeKeys = new Set([
    ...Object.keys(entry.calls ?? {}),
    ...Object.keys(entry.puts ?? {})
  ]);
  const sortedStrikes = [...allStrikeKeys]
    .map(Number)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);

  if (!sortedStrikes.length) {
    destroyChart(chartKey);
    return;
  }

  const labels = sortedStrikes.map((s) => formatNumber(s, 0));
  const vencData = sortedStrikes.map((s) => {
    const price = entry.calls?.[strikeKey(s)];
    return Number.isFinite(price) ? getBaseExtrinsicValue(s, price, entry.ggal, "call") / entry.ggal : null;
  });
  const venpData = sortedStrikes.map((s) => {
    const price = entry.puts?.[strikeKey(s)];
    return Number.isFinite(price) ? getBaseExtrinsicValue(s, price, entry.ggal, "put") / entry.ggal : null;
  });

  const dateLabel = entry.fechaRaw ?? "";
  elements.tasasVenChartTitle.textContent = `VEN por Strike${dateLabel ? ` — ${dateLabel}` : ""}`;

  const commonPointStyle = {
    pointRadius: 4,
    pointHoverRadius: 6,
    tension: 0.2,
    fill: false,
    spanGaps: true
  };

  const datasets = [
    {
      label: "VENC (Call)",
      data: vencData,
      borderColor: "#4fc3f7",
      backgroundColor: "#4fc3f7",
      ...commonPointStyle
    },
    {
      label: "VENP (Put)",
      data: venpData,
      borderColor: "#ef5350",
      backgroundColor: "#ef5350",
      ...commonPointStyle
    }
  ];

  captureChartVisibilityState(chartKey);
  applyChartVisibilityState(chartKey, datasets);
  destroyChart(chartKey);

  state.charts[chartKey] = new Chart(elements.tasasVenChart, {
    type: "line",
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "nearest", intersect: false },
      layout: { padding: { left: 10, right: 22, top: 10 } },
      plugins: {
        legend: {
          display: true,
          onClick: handlePersistentLegendClick,
          labels: { color: "#c7d7ef" }
        },
        tooltip: {
          displayColors: true,
          backgroundColor: "#111c29",
          borderColor: "rgba(116, 150, 189, 0.22)",
          borderWidth: 1,
          titleColor: "#eaf2ff",
          bodyColor: "#c7d7ef",
          callbacks: {
            label: (context) => `${context.dataset.label}: ${formatPercent(context.parsed.y)}`
          }
        }
      },
      animation: false,
      scales: {
        x: {
          offset: true,
          ticks: { color: "#8ea7c6", maxRotation: 45, minRotation: 45 },
          grid: { color: "rgba(116, 150, 189, 0.08)" },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        },
        y: {
          grace: "5%",
          ticks: { color: "#8ea7c6", callback: (v) => formatPercent(v) },
          grid: { color: "rgba(116, 150, 189, 0.12)" },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        }
      }
    }
  });
}

function findClosestEntry(sortedEntries, targetMs) {
  let closest = null;
  let minDiff = Infinity;
  for (const entry of sortedEntries) {
    const entryMs = new Date(entry.fechaRaw).getTime();
    const diff = Math.abs(entryMs - targetMs);
    if (diff < minDiff) { minDiff = diff; closest = entry; }
  }
  return closest;
}

function makeTasasChartOptions(yLeftFormatter, yRightFormatter) {
  const scales = {
    x: {
      offset: true,
      ticks: { color: "#8ea7c6", maxRotation: 45, minRotation: 45, autoSkip: true, maxTicksLimit: 24 },
      grid: { color: "rgba(116, 150, 189, 0.08)" },
      border: { color: "rgba(116, 150, 189, 0.18)" }
    },
    y: {
      position: "left",
      grace: "5%",
      ticks: { color: "#8ea7c6", callback: (v) => yLeftFormatter(v) },
      grid: { color: "rgba(116, 150, 189, 0.12)" },
      border: { color: "rgba(116, 150, 189, 0.18)" }
    }
  };
  if (yRightFormatter) {
    scales.y2 = {
      position: "right",
      grace: "5%",
      ticks: { color: "#8ea7c6", callback: (v) => yRightFormatter(v) },
      grid: { drawOnChartArea: false },
      border: { color: "rgba(116, 150, 189, 0.18)" }
    };
  }
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "nearest", intersect: false },
    layout: { padding: { left: 10, right: 22, top: 10 } },
    plugins: {
      legend: { display: true, onClick: handlePersistentLegendClick, labels: { color: "#c7d7ef" } },
      tooltip: {
        displayColors: true,
        backgroundColor: "#111c29",
        borderColor: "rgba(116, 150, 189, 0.22)",
        borderWidth: 1,
        titleColor: "#eaf2ff",
        bodyColor: "#c7d7ef"
      }
    },
    animation: false,
    scales
  };
}

function renderTasasVrpChart(base1Strike) {
  const chartKey = "tasasVrp";

  if (!Number.isFinite(base1Strike) || !state.historyByDate.length) {
    destroyChart(chartKey);
    return;
  }

  const b1Key = strikeKey(base1Strike);
  const b1TypeKey = state.optionTypes.base1 === "put" ? "puts" : "calls";
  const sorted = [...state.historyByDate].sort((a, b) => a.fechaRaw.localeCompare(b.fechaRaw));

  const labels = [];
  const impliedData = [];
  const realizedData = [];
  const vrpData = [];

  for (const entry of sorted) {
    if (state.selectedFechaDesde && entry.fechaRaw < state.selectedFechaDesde) continue;
    const price1 = entry[b1TypeKey]?.[b1Key];
    if (!Number.isFinite(price1) || !Number.isFinite(entry.ggal) || entry.ggal === 0) continue;

    const dte = getDaysToOpex(entry.fechaRaw);
    const ven = getBaseExtrinsicValue(base1Strike, price1, entry.ggal, state.optionTypes.base1) / entry.ggal;
    const targetMs = new Date(entry.fechaRaw).getTime() + dte * 86400000;
    const futureEntry = findClosestEntry(sorted, targetMs);
    const realized = (futureEntry && futureEntry.fechaRaw > entry.fechaRaw && Number.isFinite(futureEntry.ggal))
      ? Math.abs(futureEntry.ggal - entry.ggal) / entry.ggal
      : null;

    const [yr, mo, dy] = entry.fechaRaw.split("-");
    labels.push(`${dy}/${mo}`);
    impliedData.push(ven);
    realizedData.push(realized);
    vrpData.push(realized !== null ? ven - realized : null);
  }

  if (!labels.length) { destroyChart(chartKey); return; }

  const b1Label = formatOptionLabel(state.optionTypes.base1, base1Strike);
  elements.tasasVrpChartTitle.textContent = `VRP — ${b1Label}`;

  const pt = { tension: 0.2, fill: false, spanGaps: true, pointRadius: 3, pointHoverRadius: 5 };
  const datasets = [
    { label: "VEN implícito", data: impliedData, borderColor: "#4fc3f7", backgroundColor: "#4fc3f7", yAxisID: "y", ...pt },
    { label: "Movimiento realizado", data: realizedData, borderColor: "#66bb6a", backgroundColor: "#66bb6a", yAxisID: "y", ...pt },
    { label: "VRP (impl − real)", data: vrpData, borderColor: "#ffa726", backgroundColor: "#ffa726", yAxisID: "y", borderDash: [4, 3], ...pt }
  ];

  captureChartVisibilityState(chartKey);
  applyChartVisibilityState(chartKey, datasets);
  destroyChart(chartKey);

  const opts = makeTasasChartOptions((v) => formatPercent(v));
  opts.plugins.tooltip.callbacks = { label: (ctx) => `${ctx.dataset.label}: ${formatPercent(ctx.parsed.y)}` };
  state.charts[chartKey] = new Chart(elements.tasasVrpChart, { type: "line", data: { labels, datasets }, options: opts });
}

function renderTasasRankChart(base1Strike, base2Strike) {
  const chartKey = "tasasRank";

  if (!Number.isFinite(base1Strike) || !Number.isFinite(base2Strike) || !state.historyByDate.length) {
    destroyChart(chartKey);
    return;
  }

  const b1Key = strikeKey(base1Strike);
  const b2Key = strikeKey(base2Strike);
  const b1TypeKey = state.optionTypes.base1 === "put" ? "puts" : "calls";
  const b2TypeKey = state.optionTypes.base2 === "put" ? "puts" : "calls";

  const sorted = [...state.historyByDate].sort((a, b) => a.fechaRaw.localeCompare(b.fechaRaw));

  // Compute full historical VEN for rank context (no date filter)
  const allVen1 = sorted
    .map((e) => {
      const p = e[b1TypeKey]?.[b1Key];
      return (Number.isFinite(p) && Number.isFinite(e.ggal) && e.ggal > 0)
        ? getBaseExtrinsicValue(base1Strike, p, e.ggal, state.optionTypes.base1) / e.ggal
        : null;
    })
    .filter((v) => v !== null)
    .sort((a, b) => a - b);

  const labels = [];
  const ven1Data = [];
  const ven2Data = [];
  const rankData = [];

  for (const entry of sorted) {
    if (state.selectedFechaDesde && entry.fechaRaw < state.selectedFechaDesde) continue;
    const p1 = entry[b1TypeKey]?.[b1Key];
    const p2 = entry[b2TypeKey]?.[b2Key];
    if (!Number.isFinite(p1) && !Number.isFinite(p2)) continue;
    if (!Number.isFinite(entry.ggal) || entry.ggal === 0) continue;

    const ven1 = Number.isFinite(p1) ? getBaseExtrinsicValue(base1Strike, p1, entry.ggal, state.optionTypes.base1) / entry.ggal : null;
    const ven2 = Number.isFinite(p2) ? getBaseExtrinsicValue(base2Strike, p2, entry.ggal, state.optionTypes.base2) / entry.ggal : null;
    const rank = ven1 !== null ? percentileOf(ven1, allVen1) : null;

    const [yr, mo, dy] = entry.fechaRaw.split("-");
    labels.push(`${dy}/${mo}`);
    ven1Data.push(ven1);
    ven2Data.push(ven2);
    rankData.push(rank);
  }

  if (!labels.length) { destroyChart(chartKey); return; }

  const b1Label = formatOptionLabel(state.optionTypes.base1, base1Strike);
  const b2Label = formatOptionLabel(state.optionTypes.base2, base2Strike);
  elements.tasasRankChartTitle.textContent = `VEN + Rank — ${b1Label} / ${b2Label}`;

  const pt = { tension: 0.2, fill: false, spanGaps: true, pointRadius: 3, pointHoverRadius: 5 };
  const datasets = [
    { label: `VEN ${b1Label}`, data: ven1Data, borderColor: "#4fc3f7", backgroundColor: "#4fc3f7", yAxisID: "y", ...pt },
    { label: `VEN ${b2Label}`, data: ven2Data, borderColor: "#ef5350", backgroundColor: "#ef5350", yAxisID: "y", ...pt },
    { label: `Rank ${b1Label}`, data: rankData, borderColor: "#f0c24b", backgroundColor: "#f0c24b", yAxisID: "y2", borderDash: [4, 3], pointRadius: 2, pointHoverRadius: 4, tension: 0.2, fill: false, spanGaps: true }
  ];

  captureChartVisibilityState(chartKey);
  applyChartVisibilityState(chartKey, datasets);
  destroyChart(chartKey);

  const opts = makeTasasChartOptions((v) => formatPercent(v), (v) => `${formatNumber(v, 0)}%`);
  opts.scales.y2.min = 0;
  opts.scales.y2.max = 100;
  opts.scales.y2.grace = 0;
  opts.plugins.tooltip.callbacks = {
    label: (ctx) => ctx.dataset.yAxisID === "y2"
      ? `${ctx.dataset.label}: ${formatNumber(ctx.parsed.y, 1)}%`
      : `${ctx.dataset.label}: ${formatPercent(ctx.parsed.y)}`
  };
  state.charts[chartKey] = new Chart(elements.tasasRankChart, { type: "line", data: { labels, datasets }, options: opts });
}

function renderTasasThetaChart(base1Strike, base2Strike) {
  const chartKey = "tasasTheta";

  if (!Number.isFinite(base1Strike) || !Number.isFinite(base2Strike) || !state.historyByDate.length) {
    destroyChart(chartKey);
    return;
  }

  const b1Key = strikeKey(base1Strike);
  const b2Key = strikeKey(base2Strike);
  const b1TypeKey = state.optionTypes.base1 === "put" ? "puts" : "calls";
  const b2TypeKey = state.optionTypes.base2 === "put" ? "puts" : "calls";

  const data1 = [];
  const data2 = [];

  for (const entry of state.historyByDate) {
    if (state.selectedFechaDesde && entry.fechaRaw < state.selectedFechaDesde) continue;
    if (!Number.isFinite(entry.ggal) || entry.ggal === 0) continue;
    const dte = getDaysToOpex(entry.fechaRaw);
    if (!Number.isFinite(dte) || dte < 0) continue;

    const p1 = entry[b1TypeKey]?.[b1Key];
    const p2 = entry[b2TypeKey]?.[b2Key];
    if (Number.isFinite(p1)) data1.push({ x: dte, y: getBaseExtrinsicValue(base1Strike, p1, entry.ggal, state.optionTypes.base1) / entry.ggal });
    if (Number.isFinite(p2)) data2.push({ x: dte, y: getBaseExtrinsicValue(base2Strike, p2, entry.ggal, state.optionTypes.base2) / entry.ggal });
  }

  if (!data1.length && !data2.length) { destroyChart(chartKey); return; }

  const b1Label = formatOptionLabel(state.optionTypes.base1, base1Strike);
  const b2Label = formatOptionLabel(state.optionTypes.base2, base2Strike);
  elements.tasasThetaChartTitle.textContent = `Theta Decay — ${b1Label} / ${b2Label}`;

  const datasets = [
    { label: `VEN ${b1Label}`, data: data1, backgroundColor: "#4fc3f780", borderColor: "#4fc3f7", pointRadius: 5, pointHoverRadius: 7 },
    { label: `VEN ${b2Label}`, data: data2, backgroundColor: "#ef535080", borderColor: "#ef5350", pointRadius: 5, pointHoverRadius: 7 }
  ];

  captureChartVisibilityState(chartKey);
  applyChartVisibilityState(chartKey, datasets);
  destroyChart(chartKey);

  const opts = makeTasasChartOptions((v) => formatPercent(v));
  opts.scales.x = {
    type: "linear",
    title: { display: true, text: "DTE (días al vencimiento)", color: "#8ea7c6" },
    ticks: { color: "#8ea7c6" },
    grid: { color: "rgba(116, 150, 189, 0.08)" },
    border: { color: "rgba(116, 150, 189, 0.18)" }
  };
  opts.plugins.tooltip.callbacks = {
    title: (items) => `DTE: ${items[0]?.parsed.x} días`,
    label: (ctx) => `${ctx.dataset.label}: ${formatPercent(ctx.parsed.y)}`
  };
  state.charts[chartKey] = new Chart(elements.tasasThetaChart, { type: "scatter", data: { datasets }, options: opts });
}

function renderTasasSkewChart() {
  const chartKey = "tasasSkew";
  const entry = state.liveEntry ?? state.historyByDate.at(-1);

  if (!entry || !Number.isFinite(entry.ggal) || entry.ggal === 0) {
    destroyChart(chartKey);
    return;
  }

  const allStrikeKeys = new Set([
    ...Object.keys(entry.calls ?? {}),
    ...Object.keys(entry.puts ?? {})
  ]);
  const sortedStrikes = [...allStrikeKeys].map(Number).filter(Number.isFinite).sort((a, b) => a - b);

  if (!sortedStrikes.length) { destroyChart(chartKey); return; }

  const callData = [];
  const putData = [];

  for (const s of sortedStrikes) {
    const moneyness = s / entry.ggal;
    const callPrice = entry.calls?.[strikeKey(s)];
    const putPrice = entry.puts?.[strikeKey(s)];
    if (Number.isFinite(callPrice)) callData.push({ x: moneyness, y: getBaseExtrinsicValue(s, callPrice, entry.ggal, "call") / entry.ggal });
    if (Number.isFinite(putPrice)) putData.push({ x: moneyness, y: getBaseExtrinsicValue(s, putPrice, entry.ggal, "put") / entry.ggal });
  }

  const dateLabel = entry.fechaRaw ?? "";
  elements.tasasSkewChartTitle.textContent = `Volatility Skew / Smile${dateLabel ? ` — ${dateLabel}` : ""}`;

  const pt = { tension: 0.2, fill: false, spanGaps: true, pointRadius: 4, pointHoverRadius: 6 };
  const datasets = [
    { label: "VENC (Call)", data: callData, borderColor: "#4fc3f7", backgroundColor: "#4fc3f7", ...pt },
    { label: "VENP (Put)", data: putData, borderColor: "#ef5350", backgroundColor: "#ef5350", ...pt }
  ];

  captureChartVisibilityState(chartKey);
  applyChartVisibilityState(chartKey, datasets);
  destroyChart(chartKey);

  const opts = makeTasasChartOptions((v) => formatPercent(v));
  opts.scales.x = {
    type: "linear",
    title: { display: true, text: "Moneyness (K/S)", color: "#8ea7c6" },
    ticks: { color: "#8ea7c6", callback: (v) => formatNumber(v, 2) },
    grid: { color: "rgba(116, 150, 189, 0.08)" },
    border: { color: "rgba(116, 150, 189, 0.18)" }
  };
  opts.plugins.tooltip.callbacks = {
    title: (items) => `K/S: ${formatNumber(items[0]?.parsed.x, 3)}`,
    label: (ctx) => `${ctx.dataset.label}: ${formatPercent(ctx.parsed.y)}`
  };
  state.charts[chartKey] = new Chart(elements.tasasSkewChart, { type: "line", data: { datasets }, options: opts });
}

function createTemporalLivePlugin(chartKey, liveIndex, seriesEntries) {
  return {
    id: `pointLabels-${chartKey}`,
    afterDatasetsDraw(chart) {
      const ctx = chart.ctx;
      ctx.save();
      ctx.font = "12px Barlow, sans-serif";

      seriesEntries.forEach(({ datasetIndex, values }) => {
        const datasetMeta = chart.getDatasetMeta(datasetIndex);
        if (!datasetMeta?.data) return;

        const targetIndex = liveIndex >= 0 ? liveIndex : values.length - 1;
        const value = values[targetIndex];
        if (!Number.isFinite(value)) return;

        const element = datasetMeta.data[targetIndex];
        if (!element) return;

        const label = formatNumber(value, 2);
        const placement = chooseSpecialLabelPlacement(chart, element, label, ctx);
        ctx.fillStyle = liveIndex >= 0 ? "#22c55e" : "#a78bfa";
        ctx.textAlign = placement.align;
        ctx.textBaseline = placement.baseline;
        ctx.fillText(label, placement.x, placement.y);
      });

      ctx.restore();
    }
  };
}

function renderTasasTemporalChart(base1Strike, base2Strike) {
  const chartKey = "tasasTemporal";

  if (!Number.isFinite(base1Strike) || !Number.isFinite(base2Strike) || !state.historyByDate.length) {
    destroyChart(chartKey);
    return;
  }

  const b1Key = strikeKey(base1Strike);
  const b2Key = strikeKey(base2Strike);
  const b1TypeKey = state.optionTypes.base1 === "put" ? "puts" : "calls";
  const b2TypeKey = state.optionTypes.base2 === "put" ? "puts" : "calls";

  const allEntries = [...state.historyByDate];
  if (state.liveEntry && !state.historyByDate.some((e) => e.fechaRaw === state.liveEntry.fechaRaw)) {
    allEntries.push({ ...state.liveEntry, isLive: true });
  }
  const sorted = allEntries.sort((a, b) => a.fechaRaw.localeCompare(b.fechaRaw));

  const labels = [];
  const ve1Data = [];
  const ve2Data = [];
  const straddleData = [];
  const ggalData = [];
  let liveIndex = -1;

  for (const entry of sorted) {
    if (state.selectedFechaDesde && entry.fechaRaw < state.selectedFechaDesde) continue;
    const price1 = entry[b1TypeKey]?.[b1Key];
    const price2 = entry[b2TypeKey]?.[b2Key];
    if (!Number.isFinite(price1) && !Number.isFinite(price2)) continue;
    if (entry.isLive) liveIndex = labels.length;
    const [yr, mo, dy] = entry.fechaRaw.split("-");
    labels.push(`${dy}/${mo}`);
    ve1Data.push(Number.isFinite(price1) ? getBaseExtrinsicValue(base1Strike, price1, entry.ggal, state.optionTypes.base1) : null);
    ve2Data.push(Number.isFinite(price2) ? getBaseExtrinsicValue(base2Strike, price2, entry.ggal, state.optionTypes.base2) : null);
    straddleData.push((Number.isFinite(price1) && Number.isFinite(price2)) ? price1 + price2 : null);
    ggalData.push(Number.isFinite(entry.ggal) ? entry.ggal : null);
  }

  if (!labels.length) {
    destroyChart(chartKey);
    return;
  }

  const b1Label = formatOptionLabel(state.optionTypes.base1, base1Strike);
  const b2Label = formatOptionLabel(state.optionTypes.base2, base2Strike);
  elements.tasasTemporalChartTitle.textContent = `VE Temporal — ${b1Label} / ${b2Label}`;

  const livePointRadius = (dataIndex, defaultRadius) => {
    if (dataIndex === liveIndex) return 6;
    const lastIdx = liveIndex >= 0 ? liveIndex - 1 : ve1Data.length - 1;
    if (dataIndex === lastIdx) return 5;
    return defaultRadius;
  };

  const livePointColor = (dataIndex, baseColor) => {
    if (dataIndex === liveIndex) return "#22c55e";
    const lastIdx = liveIndex >= 0 ? liveIndex - 1 : ve1Data.length - 1;
    if (dataIndex === lastIdx) return "#a78bfa";
    return baseColor;
  };

  const datasets = [
    {
      label: `VE ${b1Label}`,
      data: ve1Data,
      borderColor: "#4fc3f7",
      backgroundColor: "#4fc3f7",
      yAxisID: "y",
      pointRadius: (context) => livePointRadius(context.dataIndex, 3),
      pointHoverRadius: 5,
      pointBackgroundColor: (context) => livePointColor(context.dataIndex, "#4fc3f7"),
      segment: { borderDash: (context) => getLiveSegmentBorderDash(context, liveIndex) },
      tension: 0.2,
      fill: false,
      spanGaps: true
    },
    {
      label: `VE ${b2Label}`,
      data: ve2Data,
      borderColor: "#ef5350",
      backgroundColor: "#ef5350",
      yAxisID: "y",
      pointRadius: (context) => livePointRadius(context.dataIndex, 3),
      pointHoverRadius: 5,
      pointBackgroundColor: (context) => livePointColor(context.dataIndex, "#ef5350"),
      segment: { borderDash: (context) => getLiveSegmentBorderDash(context, liveIndex) },
      tension: 0.2,
      fill: false,
      spanGaps: true
    },
    {
      label: "Straddle",
      data: straddleData,
      borderColor: "#66bb6a",
      backgroundColor: "#66bb6a",
      yAxisID: "y2",
      borderDash: [4, 3],
      segment: { borderDash: (context) => getLiveSegmentBorderDash(context, liveIndex) },
      pointRadius: 2,
      pointHoverRadius: 4,
      tension: 0.2,
      fill: false,
      spanGaps: true
    },
    {
      label: "GGAL",
      data: ggalData,
      borderColor: "#f0c24b",
      backgroundColor: "#f0c24b",
      yAxisID: "y3",
      borderDash: [6, 3],
      segment: { borderDash: (context) => getLiveSegmentBorderDash(context, liveIndex) },
      pointRadius: 0,
      pointHoverRadius: 4,
      tension: 0.2,
      fill: false,
      spanGaps: true
    }
  ];

  captureChartVisibilityState(chartKey);
  applyChartVisibilityState(chartKey, datasets);
  destroyChart(chartKey);

  state.charts[chartKey] = new Chart(elements.tasasTemporalChart, {
    type: "line",
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "nearest", intersect: false },
      layout: { padding: { left: 10, right: 22, top: 10 } },
      plugins: {
        legend: {
          display: true,
          onClick: handlePersistentLegendClick,
          labels: { color: "#c7d7ef" }
        },
        tooltip: {
          displayColors: true,
          backgroundColor: "#111c29",
          borderColor: "rgba(116, 150, 189, 0.22)",
          borderWidth: 1,
          titleColor: "#eaf2ff",
          bodyColor: "#c7d7ef",
          callbacks: {
            label: (context) => `${context.dataset.label}: ${formatNumber(context.parsed.y, 2)}`
          }
        }
      },
      animation: false,
      scales: {
        x: {
          offset: true,
          ticks: { color: "#8ea7c6", maxRotation: 45, minRotation: 45, autoSkip: false },
          grid: { color: "rgba(116, 150, 189, 0.08)" },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        },
        y: {
          position: "left",
          grace: "5%",
          ticks: { color: "#8ea7c6", callback: (v) => formatNumber(v, 0) },
          grid: { color: "rgba(116, 150, 189, 0.12)" },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        },
        y2: {
          position: "right",
          grace: "5%",
          ticks: { color: "#66bb6a", callback: (v) => formatNumber(v, 2) },
          grid: { drawOnChartArea: false },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        },
        y3: {
          position: "right",
          offset: true,
          grace: "5%",
          ticks: { color: "#f0c24b", callback: (v) => formatNumber(v, 0) },
          grid: { drawOnChartArea: false },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        }
      }
    },
    plugins: [createTemporalLivePlugin(chartKey, liveIndex, [
      { datasetIndex: 0, values: ve1Data },
      { datasetIndex: 1, values: ve2Data }
    ])]
  });
}

function renderTasasPrimaChart(base1Strike, base2Strike) {
  const chartKey = "tasasPrima";

  if (!Number.isFinite(base1Strike) || !Number.isFinite(base2Strike) || !state.historyByDate.length) {
    destroyChart(chartKey);
    return;
  }

  const b1Key = strikeKey(base1Strike);
  const b2Key = strikeKey(base2Strike);
  const b1TypeKey = state.optionTypes.base1 === "put" ? "puts" : "calls";
  const b2TypeKey = state.optionTypes.base2 === "put" ? "puts" : "calls";

  const sorted = [...state.historyByDate].sort((a, b) => a.fechaRaw.localeCompare(b.fechaRaw));
  const labels = [];
  const p1Data = [];
  const p2Data = [];
  const straddleData = [];
  const ggalData = [];

  for (const entry of sorted) {
    if (state.selectedFechaDesde && entry.fechaRaw < state.selectedFechaDesde) continue;
    const price1 = entry[b1TypeKey]?.[b1Key];
    const price2 = entry[b2TypeKey]?.[b2Key];
    if (!Number.isFinite(price1) && !Number.isFinite(price2)) continue;
    const [yr, mo, dy] = entry.fechaRaw.split("-");
    labels.push(`${dy}/${mo}`);
    p1Data.push(Number.isFinite(price1) ? price1 : null);
    p2Data.push(Number.isFinite(price2) ? price2 : null);
    straddleData.push((Number.isFinite(price1) && Number.isFinite(price2)) ? price1 + price2 : null);
    ggalData.push(Number.isFinite(entry.ggal) ? entry.ggal : null);
  }

  if (!labels.length) { destroyChart(chartKey); return; }

  const b1Label = formatOptionLabel(state.optionTypes.base1, base1Strike);
  const b2Label = formatOptionLabel(state.optionTypes.base2, base2Strike);
  elements.tasasPrimaChartTitle.textContent = `Prima Temporal — ${b1Label} / ${b2Label}`;

  const commonPointStyle = { pointRadius: 3, pointHoverRadius: 5, tension: 0.2, fill: false, spanGaps: true };

  const datasets = [
    { label: `Prima ${b1Label}`, data: p1Data, borderColor: "#4fc3f7", backgroundColor: "#4fc3f7", yAxisID: "y", ...commonPointStyle },
    { label: `Prima ${b2Label}`, data: p2Data, borderColor: "#ef5350", backgroundColor: "#ef5350", yAxisID: "y", ...commonPointStyle },
    { label: "Straddle", data: straddleData, borderColor: "#66bb6a", backgroundColor: "#66bb6a", yAxisID: "y2", borderDash: [4, 3], pointRadius: 2, pointHoverRadius: 4, tension: 0.2, fill: false, spanGaps: true },
    { label: "GGAL", data: ggalData, borderColor: "#f0c24b", backgroundColor: "#f0c24b", yAxisID: "y3", borderDash: [6, 3], pointRadius: 0, pointHoverRadius: 4, tension: 0.2, fill: false, spanGaps: true }
  ];

  captureChartVisibilityState(chartKey);
  applyChartVisibilityState(chartKey, datasets);
  destroyChart(chartKey);

  state.charts[chartKey] = new Chart(elements.tasasPrimaChart, {
    type: "line",
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "nearest", intersect: false },
      layout: { padding: { left: 10, right: 22, top: 10 } },
      plugins: {
        legend: { display: true, onClick: handlePersistentLegendClick, labels: { color: "#c7d7ef" } },
        tooltip: {
          displayColors: true,
          backgroundColor: "#111c29",
          borderColor: "rgba(116, 150, 189, 0.22)",
          borderWidth: 1,
          titleColor: "#eaf2ff",
          bodyColor: "#c7d7ef",
          callbacks: { label: (ctx) => `${ctx.dataset.label}: ${formatNumber(ctx.parsed.y, 2)}` }
        }
      },
      animation: false,
      scales: {
        x: {
          offset: true,
          ticks: { color: "#8ea7c6", maxRotation: 45, minRotation: 45, autoSkip: true, maxTicksLimit: 20 },
          grid: { color: "rgba(116, 150, 189, 0.08)" },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        },
        y: {
          position: "left",
          grace: "5%",
          ticks: { color: "#8ea7c6", callback: (v) => formatNumber(v, 2) },
          grid: { color: "rgba(116, 150, 189, 0.12)" },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        },
        y2: {
          position: "right",
          grace: "5%",
          ticks: { color: "#66bb6a", callback: (v) => formatNumber(v, 2) },
          grid: { drawOnChartArea: false },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        },
        y3: {
          position: "right",
          offset: true,
          grace: "5%",
          ticks: { color: "#f0c24b", callback: (v) => formatNumber(v, 0) },
          grid: { drawOnChartArea: false },
          border: { color: "rgba(116, 150, 189, 0.18)" }
        }
      }
    }
  });
}

// ─── Analizador ──────────────────────────────────────────────────────────────

function analizadorSignalBadge(rank, buyLabel, sellLabel, tooltip, extraAttrs = '') {
  const tip = tooltip ? ` data-tooltip="${tooltip.replace(/"/g, '&quot;')}"` : '';
  if (rank === null || !Number.isFinite(rank)) {
    return `<span class="signal-badge signal-neutral"${tip}${extraAttrs}>Sin historial</span>`;
  }
  if (rank < 30) return `<span class="signal-badge signal-buy"${tip}${extraAttrs}>${buyLabel}</span>`;
  if (rank > 70) return `<span class="signal-badge signal-sell"${tip}${extraAttrs}>${sellLabel}</span>`;
  return `<span class="signal-badge signal-neutral"${tip}${extraAttrs}>Neutral</span>`;
}

function analizadorBuildSingleTooltip(row) {
  const veRankStr = row.veRank !== null && Number.isFinite(row.veRank) ? `${row.veRank.toFixed(2)}%` : 'sin datos';
  const ivRankStr = row.ivRank !== null && Number.isFinite(row.ivRank) ? `${row.ivRank.toFixed(2)}%` : 'sin datos';
  const veRatioStr = `${(row.veRatio * 100).toFixed(2)}%`;
  const ivStr = (row.iv !== null && Number.isFinite(row.iv)) ? `${(row.iv * 100).toFixed(2)}%` : 'sin DTE';
  const signalDir = analizadorCombinedSignal(row.veRank, row.ivRank);
  const signalLabel = signalDir === null ? 'Sin historial suficiente'
    : signalDir < 0 ? `Barata → ${row.isCall ? 'Comprar Call' : 'Comprar Put'}`
    : signalDir > 0 ? `Cara → ${row.isCall ? 'Vender Call' : 'Vender Put'}`
    : 'Neutral';
  const lines = [
    `VE/Spot: ${veRatioStr} → rank ${veRankStr}`,
    `IV: ${ivStr} → rank ${ivRankStr}`,
    `Señal: ${signalLabel}`,
    `Muestras: VE ${row.histVeCount}${row.histIvCount ? ` | IV ${row.histIvCount}` : ''} (±30% moneyness)`
  ];
  if (row.histVeCount < ANALIZADOR_MIN_HIST_SAMPLES) {
    lines.unshift(`⚠ Historial insuficiente (mín. ${ANALIZADOR_MIN_HIST_SAMPLES} sesiones)`);
  }
  return lines.join('\n');
}

function analizadorBuildFiguraTooltip(row) {
  const normStr = Number.isFinite(row.norm) ? `${(row.norm * 100).toFixed(2)}%` : '--';
  const rankStr = row.rank !== null && Number.isFinite(row.rank) ? `${row.rank.toFixed(2)}%` : 'sin datos';
  const signalLabel = row.rank === null ? 'Sin historial suficiente'
    : row.rank < 30 ? row.buyLabel
    : row.rank > 70 ? row.sellLabel
    : 'Neutral';
  const lines = [
    `${row.name}: ${formatNumber(row.s1, 0)} / ${formatNumber(row.s2, 0)}`,
    `Costo norm.: ${normStr} del spread/subyacente`,
    `Rank histórico: ${rankStr}`,
    `Señal: ${signalLabel}`,
    `Muestras: ${row.histCount} sesiones (±30% moneyness)`
  ];
  if (row.histCount < ANALIZADOR_MIN_HIST_SAMPLES) {
    lines.splice(1, 0, `⚠ Historial insuficiente (mín. ${ANALIZADOR_MIN_HIST_SAMPLES})`);
  }
  return lines.join('\n');
}

function analizadorRankCell(rank) {
  if (rank === null || !Number.isFinite(rank)) return `<td>--</td>`;
  return `<td>${rank.toFixed(2)}%</td>`;
}

function analizadorCombinedSignal(veRank, ivRank) {
  const veDir = veRank !== null && Number.isFinite(veRank) ? (veRank < 30 ? -1 : veRank > 70 ? 1 : 0) : null;
  const ivDir = ivRank !== null && Number.isFinite(ivRank) ? (ivRank < 30 ? -1 : ivRank > 70 ? 1 : 0) : null;
  if (veDir === null && ivDir === null) return null;
  if (veDir === ivDir && veDir !== 0) return veDir;
  if (veDir === null) return ivDir;
  if (ivDir === null) return veDir;
  if (veDir !== 0 || ivDir !== 0) {
    if (veDir === ivDir) return veDir;
    if (veDir !== 0 && ivDir === 0) return veDir;
    if (ivDir !== 0 && veDir === 0) return ivDir;
  }
  return 0;
}

function renderAnalizadorSingleTable(rows, tbody, filters) {
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="placeholder">Sin strikes cercanos con datos.</td></tr>`;
    return;
  }
  const visibleRows = rows.filter(r => {
    const dir = analizadorCombinedSignal(r.veRank, r.ivRank);
    if (dir === null) return filters.showSinHistorial;
    if (dir < 0) return filters.showBarata;
    if (dir > 0) return filters.showCara;
    return filters.showNeutral;
  });
  if (!visibleRows.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="placeholder">Todos los strikes están ocultos por los filtros.</td></tr>`;
    return;
  }
  const html = visibleRows.map(r => {
    const isCall = r.isCall;
    const buyLabel = isCall ? "Barata · Comprar Call" : "Barata · Comprar Put";
    const sellLabel = isCall ? "Cara · Vender Call" : "Cara · Vender Put";
    const signalDir = analizadorCombinedSignal(r.veRank, r.ivRank);
    const tooltip = analizadorBuildSingleTooltip(r);
    const tipAttr = ` data-tooltip="${tooltip.replace(/"/g, '&quot;')}"`;
    const navAttr = ` data-nav-griegas data-strike="${r.strike}" data-is-call="${isCall ? '1' : '0'}"`;
    let badge;
    if (signalDir === null) badge = `<span class="signal-badge signal-neutral"${tipAttr}${navAttr}>Sin historial</span>`;
    else if (signalDir < 0) badge = `<span class="signal-badge signal-buy"${tipAttr}${navAttr}>${buyLabel}</span>`;
    else if (signalDir > 0) badge = `<span class="signal-badge signal-sell"${tipAttr}${navAttr}>${sellLabel}</span>`;
    else badge = `<span class="signal-badge signal-neutral"${tipAttr}${navAttr}>Neutral</span>`;
    const ivStr = (r.iv !== null && Number.isFinite(r.iv)) ? `${(r.iv * 100).toFixed(2)}%` : "--";
    return `<tr>
      <td>${formatNumber(r.strike, 0)}</td>
      <td>${formatNumber(r.price, 2)}</td>
      <td>${formatNumber(r.ve, 2)}</td>
      <td>${(r.veRatio * 100).toFixed(2)}%</td>
      ${analizadorRankCell(r.veRank)}
      <td>${ivStr}</td>
      ${analizadorRankCell(r.ivRank)}
      <td>${badge}</td>
    </tr>`;
  }).join("");
  tbody.innerHTML = html;
}

function renderAnalizadorFigurasTable(rows, tbody, filters) {
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="placeholder">Sin figuras disponibles.</td></tr>`;
    return;
  }
  const visibleRows = rows.filter(r => {
    if (r.rank === null || !Number.isFinite(r.rank)) return filters.showSinHistorial;
    if (r.rank < 30) return filters.showBarata;
    if (r.rank > 70) return filters.showCara;
    return filters.showNeutral;
  });
  if (!visibleRows.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="placeholder">Todas las figuras están ocultas por los filtros.</td></tr>`;
    return;
  }
  const html = visibleRows.map(r => {
    const tooltip = analizadorBuildFiguraTooltip(r);
    const navAttrs = ` data-nav-chart data-s1="${r.s1}" data-s2="${r.s2}" data-opt-type="${r.optType}"`;
    const badge = analizadorSignalBadge(r.rank, r.buyLabel, r.sellLabel, tooltip, navAttrs);
    const costoStr = Number.isFinite(r.cost) ? formatNumber(r.cost, 2) : "--";
    const normStr = Number.isFinite(r.norm) ? `${(r.norm * 100).toFixed(2)}%` : "--";
    return `<tr>
      <td>${r.name}</td>
      <td>${formatNumber(r.s1, 0)} / ${formatNumber(r.s2, 0)}</td>
      <td>${costoStr}</td>
      <td>${normStr}</td>
      ${analizadorRankCell(r.rank)}
      <td>${badge}</td>
    </tr>`;
  }).join("");
  tbody.innerHTML = html;
}

function renderAnalizadorRecomendaciones(signals, container) {
  if (!signals.length) {
    container.innerHTML = `<p class="placeholder">No hay señales destacadas (rank &lt;30% o &gt;70%).</p>`;
    return;
  }
  const html = signals.map(s => {
    const dir = s.rank < 50 ? "buy" : "sell";
    const pct = s.rank.toFixed(1);
    const fillPct = s.rank.toFixed(0);
    const badge = dir === "buy"
      ? `<span class="signal-badge signal-buy">${s.action}</span>`
      : `<span class="signal-badge signal-sell">${s.action}</span>`;
    return `<div class="reco-item reco-${dir}">
      <span class="reco-label">${s.label}</span>
      <div class="reco-rank-bar"><div class="reco-rank-fill" style="width:${fillPct}%"></div></div>
      <span class="reco-rank">${pct}%</span>
      ${badge}
    </div>`;
  }).join("");
  container.innerHTML = html;
}

function renderAnalizador() {
  if (state.viewMode !== "analizador") return;

  const BAND = 0.30;
  const ggal = getGreeksGgal();
  if (!Number.isFinite(ggal) || ggal <= 0) {
    const ph = `<tr><td colspan="8" class="placeholder">Sin datos de subyacente.</td></tr>`;
    elements.analizadorCallsBody.innerHTML = ph;
    elements.analizadorPutsBody.innerHTML = ph;
    elements.analizadorFigurasBody.innerHTML = `<tr><td colspan="6" class="placeholder">Sin datos de subyacente.</td></tr>`;
    elements.analizadorRecoBody.innerHTML = `<p class="placeholder">Sin datos de subyacente.</p>`;
    return;
  }

  const liveEntry = state.liveEntry ?? state.historyByDate.at(-1);
  if (!liveEntry) {
    const ph = `<tr><td colspan="8" class="placeholder">Sin datos históricos.</td></tr>`;
    elements.analizadorCallsBody.innerHTML = ph;
    elements.analizadorPutsBody.innerHTML = ph;
    elements.analizadorFigurasBody.innerHTML = `<tr><td colspan="6" class="placeholder">Sin datos históricos.</td></tr>`;
    elements.analizadorRecoBody.innerHTML = `<p class="placeholder">Sin datos históricos.</p>`;
    return;
  }

  const T = getGreeksT();
  const r = parseFloat(elements.tasaRInput?.value || 0) / 100;

  const nearStrikes = state.availableStrikes.filter(s => analizadorIsNearMoney(s, ggal, BAND));

  const callRows = [];
  const putRows = [];

  for (const strike of nearStrikes) {
    const sk = strikeKey(strike);

    // Call
    const cp = liveEntry.calls?.[sk];
    if (Number.isFinite(cp) && cp > 0) {
      const ve = getBaseExtrinsicValue(strike, cp, ggal, "call");
      const veRatio = ve / ggal;
      const histVe = getAnalizadorHistVeRatios(strike, true, BAND);
      const veRank = histVe.length >= ANALIZADOR_MIN_HIST_SAMPLES ? percentileOf(veRatio, histVe) : null;
      let iv = null, ivRank = null, histIvCount = 0;
      if (Number.isFinite(T) && T > 0) {
        iv = greeksBSComputeIV(cp, ggal, strike, T, r, true);
        if (Number.isFinite(iv) && iv > 0) {
          const histIV = getAnalizadorHistIVs(strike, true, BAND, r);
          histIvCount = histIV.length;
          ivRank = histIV.length >= ANALIZADOR_MIN_HIST_SAMPLES ? percentileOf(iv, histIV) : null;
        } else {
          iv = null;
        }
      }
      callRows.push({ strike, price: cp, ve, veRatio, veRank, iv, ivRank, isCall: true, histVeCount: histVe.length, histIvCount });
    }

    // Put
    const pp = liveEntry.puts?.[sk];
    if (Number.isFinite(pp) && pp > 0) {
      const ve = getBaseExtrinsicValue(strike, pp, ggal, "put");
      const veRatio = ve / ggal;
      const histVe = getAnalizadorHistVeRatios(strike, false, BAND);
      const veRank = histVe.length >= ANALIZADOR_MIN_HIST_SAMPLES ? percentileOf(veRatio, histVe) : null;
      let iv = null, ivRank = null, histIvCountPut = 0;
      if (Number.isFinite(T) && T > 0) {
        iv = greeksBSComputeIV(pp, ggal, strike, T, r, false);
        if (Number.isFinite(iv) && iv > 0) {
          const histIV = getAnalizadorHistIVs(strike, false, BAND, r);
          histIvCountPut = histIV.length;
          ivRank = histIV.length >= ANALIZADOR_MIN_HIST_SAMPLES ? percentileOf(iv, histIV) : null;
        } else {
          iv = null;
        }
      }
      putRows.push({ strike, price: pp, ve, veRatio, veRank, iv, ivRank, isCall: false, histVeCount: histVe.length, histIvCount: histIvCountPut });
    }
  }

  const analizadorFilters = {
    showBarata: elements.analizadorFilterBarata.checked,
    showCara: elements.analizadorFilterCara.checked,
    showNeutral: elements.analizadorFilterNeutral.checked,
    showSinHistorial: elements.analizadorFilterSinHistorial.checked
  };
  renderAnalizadorSingleTable(callRows, elements.analizadorCallsBody, analizadorFilters);
  renderAnalizadorSingleTable(putRows, elements.analizadorPutsBody, analizadorFilters);

  // Figuras: pares de near-money strikes separados por `dist` posiciones
  const dist = clampInteger(elements.distanciaFigurasSelect.value, 1, 4, 1);
  const figuraRows = [];
  for (let i = 0; i < nearStrikes.length - dist; i++) {
    const s1 = nearStrikes[i];
    const s2 = nearStrikes[i + dist];
    const sk1 = strikeKey(s1), sk2 = strikeKey(s2);
    const width = s2 - s1;
    if (width <= 0) continue;

    const c1 = liveEntry.calls?.[sk1], c2 = liveEntry.calls?.[sk2];
    const p1 = liveEntry.puts?.[sk1],  p2 = liveEntry.puts?.[sk2];

    const addFigura = (name, figureType, cost, norm, buyLabel, sellLabel, optType) => {
      if (!Number.isFinite(cost)) return;
      const hist = getAnalizadorHistFiguraCost(s1, s2, figureType, BAND);
      const rank = hist.length >= ANALIZADOR_MIN_HIST_SAMPLES ? percentileOf(norm, hist) : null;
      figuraRows.push({ name, s1, s2, cost, norm, rank, buyLabel, sellLabel, histCount: hist.length, optType });
    };

    if (Number.isFinite(c1) && Number.isFinite(c2)) {
      addFigura("Bull Call Spread", "bullcall", c1 - c2, (c1 - c2) / width,
        "Barato · Comprar Bull", "Caro · Vender Bull", "call");
      const rcCost = c1 - 2 * c2;
      addFigura("Ratio Call 1×2", "callratio", rcCost, Math.abs(rcCost) / ggal,
        "Crédito fino · Comprar RI Call", "Crédito rico · Vender RC Call", "call");
      const riCost = 2 * c2 - c1;
      addFigura("Ratio Inv. Call", "callri", riCost, riCost / ggal,
        "Barato · Comprar RI Call", "Caro · Vender RI Call", "call");
    }
    if (Number.isFinite(p1) && Number.isFinite(p2)) {
      addFigura("Bear Put Spread", "bearput", p2 - p1, (p2 - p1) / width,
        "Barato · Comprar Bear", "Caro · Vender Bear", "put");
      const rpCost = p2 - 2 * p1;
      addFigura("Ratio Put 1×2", "putratio", rpCost, Math.abs(rpCost) / ggal,
        "Crédito fino · Comprar RI Put", "Crédito rico · Vender RC Put", "put");
      const riPCost = 2 * p1 - p2;
      addFigura("Ratio Inv. Put", "putri", riPCost, riPCost / ggal,
        "Barato · Comprar RI Put", "Caro · Vender RI Put", "put");
    }
  }

  renderAnalizadorFigurasTable(figuraRows, elements.analizadorFigurasBody, analizadorFilters);

  // Recomendaciones: señales no-neutrales ordenadas por distancia al 50%
  const allSignals = [];
  for (const r_ of callRows) {
    if (r_.veRank !== null && Number.isFinite(r_.veRank) && (r_.veRank < 30 || r_.veRank > 70)) {
      allSignals.push({ label: `Call ${formatNumber(r_.strike, 0)} — VE Rank`, rank: r_.veRank,
        action: r_.veRank < 30 ? "Comprar Call" : "Vender Call" });
    }
    if (r_.ivRank !== null && Number.isFinite(r_.ivRank) && (r_.ivRank < 30 || r_.ivRank > 70)) {
      allSignals.push({ label: `Call ${formatNumber(r_.strike, 0)} — IV Rank`, rank: r_.ivRank,
        action: r_.ivRank < 30 ? "Comprar Call" : "Vender Call" });
    }
  }
  for (const r_ of putRows) {
    if (r_.veRank !== null && Number.isFinite(r_.veRank) && (r_.veRank < 30 || r_.veRank > 70)) {
      allSignals.push({ label: `Put ${formatNumber(r_.strike, 0)} — VE Rank`, rank: r_.veRank,
        action: r_.veRank < 30 ? "Comprar Put" : "Vender Put" });
    }
    if (r_.ivRank !== null && Number.isFinite(r_.ivRank) && (r_.ivRank < 30 || r_.ivRank > 70)) {
      allSignals.push({ label: `Put ${formatNumber(r_.strike, 0)} — IV Rank`, rank: r_.ivRank,
        action: r_.ivRank < 30 ? "Comprar Put" : "Vender Put" });
    }
  }
  for (const f of figuraRows) {
    if (f.rank !== null && Number.isFinite(f.rank) && (f.rank < 30 || f.rank > 70)) {
      allSignals.push({ label: `${f.name} ${formatNumber(f.s1, 0)}/${formatNumber(f.s2, 0)}`, rank: f.rank,
        action: f.rank < 30 ? f.buyLabel : f.sellLabel });
    }
  }
  allSignals.sort((a, b) => Math.abs(b.rank - 50) - Math.abs(a.rank - 50));

  renderAnalizadorRecomendaciones(allSignals, elements.analizadorRecoBody);
}

// ─── Navegación desde badges del Analizador ──────────────────────────────────
[elements.analizadorCallsBody, elements.analizadorPutsBody].forEach(tbody => {
  tbody.addEventListener("click", e => {
    const badge = e.target.closest("[data-nav-griegas]");
    if (!badge) return;
    const strike = parseFloat(badge.dataset.strike);
    const isCall = badge.dataset.isCall === "1";
    if (!Number.isFinite(strike)) return;
    state.griegasSelectedStrike = strike;
    elements.griegasStrikeSelect.value = String(strike);
    state.griegasOptionType = isCall ? "call" : "put";
    updateOptionTypeButton(elements.griegasTypeButton, state.griegasOptionType);
    state.griegasCruzar = false;
    elements.griegasCruzarCheck.checked = false;
    syncGriegasCruzarUi();
    setViewMode("griegas");
    renderTable();
  });
});

elements.analizadorFigurasBody.addEventListener("click", e => {
  const badge = e.target.closest("[data-nav-chart]");
  if (!badge) return;
  const s1 = parseFloat(badge.dataset.s1);
  const s2 = parseFloat(badge.dataset.s2);
  const optType = badge.dataset.optType;
  if (!Number.isFinite(s1) || !Number.isFinite(s2)) return;
  const lower = Math.min(s1, s2);
  const upper = Math.max(s1, s2);
  elements.base1Select.value = optType === "put" ? String(upper) : String(lower);
  elements.base2Select.value = optType === "put" ? String(lower) : String(upper);
  state.optionTypes.base1 = optType;
  state.optionTypes.base2 = optType;
  syncOptionTypeUi();
  setViewMode("chart");
  renderTable();
});

// ─── Tooltip flotante para badges de Analizador ──────────────────────────────
(function() {
  const tip = elements.analizadorTooltipEl;
  let activeTarget = null;

  document.addEventListener("mouseover", e => {
    const badge = e.target.closest("[data-tooltip]");
    if (!badge) return;
    if (badge === activeTarget) return;
    activeTarget = badge;
    const text = badge.getAttribute("data-tooltip");
    tip.innerHTML = text.replace(/\n/g, "<br>");
    tip.hidden = false;
    positionTip(badge);
  });

  document.addEventListener("mouseout", e => {
    if (!activeTarget) return;
    const to = e.relatedTarget;
    if (to && (to === activeTarget || activeTarget.contains(to) || to === tip || tip.contains(to))) return;
    tip.hidden = true;
    activeTarget = null;
  });

  function positionTip(badge) {
    const rect = badge.getBoundingClientRect();
    const tipW = tip.offsetWidth || 280;
    const tipH = tip.offsetHeight || 100;
    const margin = 8;
    let left = rect.left + rect.width / 2 - tipW / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - tipW - margin));
    let top = rect.top - tipH - 8;
    if (top < margin) top = rect.bottom + 8;
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  }
})();

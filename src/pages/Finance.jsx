import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Coins,
  Package,
  RefreshCw,
  ShoppingBag,
  Wallet
} from "lucide-react";
import { obtenerResumenFinanciero } from "../services/api";
import "./Finance.css";

const currency = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 2
});

function MetricCard({ title, value, caption, icon: Icon, tone, change }) {
  const positive = typeof change === "number" && change >= 0;
  return (
    <article className="finance-metric">
      <div className={`finance-metric-icon ${tone}`}><Icon size={19} /></div>
      <span className="finance-metric-title">{title}</span>
      <strong>{value}</strong>
      <div className="finance-metric-foot">
        <span>{caption}</span>
        {typeof change === "number" && (
          <span className={positive ? "finance-change positive" : "finance-change negative"}>
            {positive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
            {Math.abs(change)}%
          </span>
        )}
      </div>
    </article>
  );
}

function Finance() {
  const [period, setPeriod] = useState("month");
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (silent = false) => {
    try {
      silent ? setRefreshing(true) : setLoading(true);
      setError("");
      const data = await obtenerResumenFinanciero(period);
      setSummary(data);
    } catch (err) {
      console.error("No se pudo cargar el resumen financiero:", err);
      setError(err.message || "No se pudo cargar la información financiera.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [period]);

  useEffect(() => {
    load();
  }, [load]);

  const maxSales = useMemo(
    () => Math.max(1, ...(summary?.daily_sales || []).map((item) => item.sales)),
    [summary]
  );

  const current = summary?.current;
  const previousLabel = period === "week" ? "vs. semana anterior" : "vs. mes anterior";

  return (
    <section className="finance-page">
      <header className="finance-heading">
        <div>
          <span className="finance-eyebrow">CONTROL DEL NEGOCIO</span>
          <h1>Finanzas</h1>
          <p>Ventas, rendimiento comercial y productos más vendidos.</p>
        </div>
        <div className="finance-heading-actions">
          <div className="finance-period-switch" role="group" aria-label="Periodo del resumen">
            <button className={period === "week" ? "selected" : ""} onClick={() => setPeriod("week")}>Semanal</button>
            <button className={period === "month" ? "selected" : ""} onClick={() => setPeriod("month")}>Mensual</button>
          </div>
          <button className="finance-refresh" onClick={() => load(true)} disabled={loading || refreshing}>
            <RefreshCw size={15} className={refreshing ? "finance-spin" : ""} />
            Actualizar
          </button>
        </div>
      </header>

      <div className="finance-period-caption">
        <CalendarDays size={16} />
        <span>{summary?.period_label || (period === "week" ? "Semana actual" : "Mes actual")}</span>
        <span className="finance-period-note">Comparación {previousLabel}</span>
      </div>

      {error && (
        <div className="finance-error"><AlertCircle size={17} />{error}</div>
      )}

      <div className="finance-metrics-grid">
        <MetricCard
          title="Ventas registradas"
          value={loading ? "—" : currency.format(current?.sales || 0)}
          caption="Pedidos entregados"
          icon={Coins}
          tone="blue"
          change={summary?.changes?.sales_percent}
        />
        <MetricCard
          title="Pedidos completados"
          value={loading ? "—" : (current?.orders || 0)}
          caption="Entregas del periodo"
          icon={ShoppingBag}
          tone="green"
          change={summary?.changes?.orders_percent}
        />
        <MetricCard
          title="Promedio por pedido"
          value={loading ? "—" : currency.format(current?.average_order || 0)}
          caption="Venta promedio"
          icon={Activity}
          tone="purple"
          change={summary?.changes?.average_order_percent}
        />
        <MetricCard
          title="Comisión estimada"
          value={loading ? "—" : currency.format(current?.commission_estimated || 0)}
          caption="Según comisión configurada"
          icon={Wallet}
          tone="pink"
        />
      </div>

      <div className="finance-content-grid">
        <article className="finance-panel finance-chart-panel">
          <div className="finance-panel-heading">
            <div>
              <h2>Comportamiento de ventas</h2>
              <p>Importe de pedidos entregados por día</p>
            </div>
            <span className="finance-panel-total">{currency.format(current?.sales || 0)}</span>
          </div>

          {loading ? (
            <div className="finance-empty">Cargando ventas...</div>
          ) : summary?.daily_sales?.length ? (
            <div className={`finance-bars ${period}`}>
              {summary.daily_sales.map((item) => (
                <div className="finance-bar-column" key={item.date} title={`${item.label}: ${currency.format(item.sales)} · ${item.orders} pedidos`}>
                  <span className="finance-bar-value">{item.sales > 0 ? currency.format(item.sales) : ""}</span>
                  <div className="finance-bar-track">
                    <div className="finance-bar-fill" style={{ height: `${Math.max(item.sales > 0 ? 5 : 0, (item.sales / maxSales) * 100)}%` }} />
                  </div>
                  <span className="finance-bar-label">{item.label}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="finance-empty">No hay ventas registradas en este periodo.</div>
          )}
        </article>

        <article className="finance-panel finance-breakdown-panel">
          <div className="finance-panel-heading">
            <div>
              <h2>Distribución estimada</h2>
              <p>Sobre las ventas entregadas</p>
            </div>
          </div>
          <div className="finance-breakdown-total">
            <span>Ventas brutas</span>
            <strong>{loading ? "—" : currency.format(current?.sales || 0)}</strong>
          </div>
          <div className="finance-breakdown-row">
            <span><i className="finance-dot commission" />Comisión Lulistrack</span>
            <strong>{loading ? "—" : currency.format(current?.commission_estimated || 0)}</strong>
          </div>
          <div className="finance-breakdown-row">
            <span><i className="finance-dot merchant" />Neto estimado del comercio</span>
            <strong>{loading ? "—" : currency.format(current?.merchant_net_estimated || 0)}</strong>
          </div>
          <div className="finance-breakdown-note">
            <AlertCircle size={15} />
            Importes informativos. Las tarifas de la pasarela, impuestos y reembolsos aún no se descuentan.
          </div>
        </article>
      </div>

      <article className="finance-panel finance-payment-panel">
        <div className="finance-panel-heading">
          <div>
            <h2>Cobros por método de pago</h2>
            <p>Pedidos entregados durante el periodo seleccionado</p>
          </div>
        </div>
        <div className="finance-payment-row">
          <span><i className="finance-dot merchant" />Efectivo al recibir</span>
          <strong>{loading ? "—" : currency.format(current?.payment_methods?.cash?.sales || 0)}</strong>
          <small>{current?.payment_methods?.cash?.orders || 0} pedidos</small>
        </div>
        <div className="finance-payment-row">
          <span><i className="finance-dot commission" />Mercado Pago</span>
          <strong>{loading ? "—" : currency.format(current?.payment_methods?.digital?.sales || 0)}</strong>
          <small>{current?.payment_methods?.digital?.orders || 0} pedidos</small>
        </div>
      </article>

      <article className="finance-panel finance-products-panel">
        <div className="finance-panel-heading">
          <div>
            <h2>Productos más vendidos</h2>
            <p>Unidades y ventas acumuladas durante el periodo</p>
          </div>
          <span className="finance-product-count"><Package size={15} />{summary?.top_products?.length || 0} productos</span>
        </div>
        {loading ? (
          <div className="finance-empty">Cargando productos...</div>
        ) : summary?.top_products?.length ? (
          <div className="finance-table-wrap">
            <table className="finance-table">
              <thead><tr><th>Producto</th><th>Unidades vendidas</th><th>Ventas</th></tr></thead>
              <tbody>
                {summary.top_products.map((product) => (
                  <tr key={product.product_name}>
                    <td><strong>{product.product_name}</strong></td>
                    <td>{product.units_sold}</td>
                    <td>{currency.format(product.sales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="finance-empty">Todavía no hay productos vendidos en pedidos entregados.</div>
        )}
      </article>

      <p className="finance-footnote">
        Las métricas se calculan con datos reales de pedidos marcados como entregados y su evidencia de entrega. Los pedidos históricos sin fecha de entrega se excluyen.
      </p>
    </section>
  );
}

export default Finance;

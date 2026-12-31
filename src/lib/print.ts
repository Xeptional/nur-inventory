import { formatNGN, formatShortDate } from './format'
import type { Order, Product, Shipment, StoreSettings } from '../types/inventory'

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function openPrintDocument(title: string, bodyHtml: string) {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 28px 32px;
      font-size: 12px;
      line-height: 1.45;
    }
    .doc { max-width: 780px; margin: 0 auto; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 16px;
      margin-bottom: 20px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 18px;
      font-weight: 800;
      letter-spacing: 0.08em;
    }
    .brand-mark {
      width: 28px; height: 28px; border-radius: 6px;
      background: #00c86b; color: #052e16;
      display: inline-flex; align-items: center; justify-content: center;
      font-weight: 900; font-size: 16px;
    }
    .muted { color: #475569; font-size: 11px; margin: 2px 0; }
    .doc-meta { text-align: right; }
    .doc-title {
      font-size: 19px; font-weight: 800; margin: 0 0 4px;
      text-transform: uppercase; letter-spacing: 0.04em; color: #047857;
    }
    .grid-2 {
      display: grid; grid-template-columns: 1fr 1fr; gap: 16px;
      margin-bottom: 18px;
    }
    .box {
      border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px;
      background: #f8fafc;
    }
    .box-label {
      font-size: 10px; font-weight: 700; text-transform: uppercase;
      letter-spacing: 0.06em; color: #64748b; margin: 0 0 6px;
    }
    .box p { margin: 2px 0; }
    table {
      width: 100%; border-collapse: collapse; margin: 14px 0 18px;
    }
    th {
      background: #0f172a; color: #ffffff;
      font-size: 10px; font-weight: 700; text-transform: uppercase;
      letter-spacing: 0.05em; padding: 9px 10px; text-align: left;
    }
    td {
      border-bottom: 1px solid #e2e8f0; padding: 9px 10px; vertical-align: top;
    }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .totals {
      width: 280px; margin-left: auto; border-top: 1px solid #cbd5e1; padding-top: 8px;
    }
    .totals-row {
      display: flex; justify-content: space-between; padding: 4px 0; font-size: 12px;
    }
    .totals-row.grand {
      border-top: 2px solid #0f172a; margin-top: 6px; padding-top: 8px;
      font-size: 15px; font-weight: 800; color: #047857;
    }
    .badge {
      display: inline-block; padding: 2px 8px; border-radius: 999px;
      font-size: 10px; font-weight: 700; text-transform: uppercase;
      border: 1px solid #047857; color: #047857; background: #ecfdf5;
    }
    .img-grid { display: flex; gap: 10px; flex-wrap: wrap; margin: 12px 0 18px; }
    .img-grid img {
      width: 140px; height: 140px; object-fit: cover;
      border-radius: 8px; border: 1px solid #cbd5e1;
    }
    .footer {
      margin-top: 32px; padding-top: 12px; border-top: 1px solid #e2e8f0;
      display: flex; justify-content: space-between; font-size: 10px; color: #64748b;
    }
    @page { margin: 14mm; size: A4; }
  </style>
</head>
<body>
  <div class="doc">${bodyHtml}</div>
</body>
</html>`

  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc) {
    document.body.removeChild(iframe)
    return
  }
  doc.open()
  doc.write(html)
  doc.close()

  iframe.onload = () => {
    setTimeout(() => {
      iframe.contentWindow?.focus()
      iframe.contentWindow?.print()
      setTimeout(() => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe)
      }, 1500)
    }, 250)
  }
}

function storeHeader(settings: StoreSettings, docTitle: string, docNumber: string, dateLabel: string) {
  return `
    <div class="header">
      <div>
        <div class="brand">
          <span class="brand-mark">N</span>
          <span>${escapeHtml(settings.store_name || 'NurInventory')}</span>
        </div>
        <p class="muted">${escapeHtml(settings.store_address)}</p>
        <p class="muted">${escapeHtml(settings.store_phone)} • ${escapeHtml(settings.store_email)}</p>
      </div>
      <div class="doc-meta">
        <div class="doc-title">${escapeHtml(docTitle)}</div>
        <p><strong>${escapeHtml(docNumber)}</strong></p>
        <p class="muted">${escapeHtml(dateLabel)}</p>
      </div>
    </div>
  `
}

export function printOrderReceipt(order: Order, settings: StoreSettings) {
  const created = new Date(order.created_at).toLocaleString('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const rows = order.items
    .map(
      (i) => `
      <tr>
        <td>
          <strong>${escapeHtml(i.product_name)}</strong>
          <div class="muted">SKU: ${escapeHtml(i.product_sku)}</div>
        </td>
        <td class="num">${i.quantity}</td>
        <td class="num">${escapeHtml(formatNGN(i.unit_price))}</td>
        <td class="num"><strong>${escapeHtml(formatNGN(i.unit_price * i.quantity))}</strong></td>
      </tr>`
    )
    .join('')

  const html = `
    ${storeHeader(settings, order.channel === 'online' ? 'Sales Invoice' : 'Sales Receipt', order.order_number, created)}
    <div class="grid-2">
      <div class="box">
        <p class="box-label">Customer Details</p>
        <p><strong>${escapeHtml(order.customer_name)}</strong></p>
        <p class="muted">${escapeHtml(order.customer_phone || 'No phone provided')}</p>
        <p style="margin-top:6px"><span class="badge">${escapeHtml(order.channel)} order</span></p>
      </div>
      <div class="box">
        <p class="box-label">Payment &amp; Status</p>
        <p>Method: <strong style="text-transform:capitalize">${escapeHtml(order.payment_method.replace(/_/g, ' '))}</strong></p>
        <p>Payment: <strong style="text-transform:capitalize">${escapeHtml(order.payment_status)}</strong></p>
        <p>Order Status: <strong style="text-transform:capitalize">${escapeHtml(order.status.replace(/_/g, ' '))}</strong></p>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Item Description</th>
          <th class="num">Qty</th>
          <th class="num">Unit Price</th>
          <th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="totals">
      <div class="totals-row"><span>Subtotal</span><span>${escapeHtml(formatNGN(order.subtotal))}</span></div>
      ${order.discount > 0 ? `<div class="totals-row"><span>Discount</span><span>-${escapeHtml(formatNGN(order.discount))}</span></div>` : ''}
      <div class="totals-row"><span>VAT (${settings.tax_rate}%)</span><span>${escapeHtml(formatNGN(order.tax))}</span></div>
      ${order.shipping_fee > 0 ? `<div class="totals-row"><span>Shipping Fee</span><span>${escapeHtml(formatNGN(order.shipping_fee))}</span></div>` : ''}
      <div class="totals-row grand"><span>Grand Total</span><span>${escapeHtml(formatNGN(order.total))}</span></div>
    </div>
    ${order.notes ? `<div class="box" style="margin-top:16px"><p class="box-label">Order Notes</p><p>${escapeHtml(order.notes)}</p></div>` : ''}
    <div class="footer">
      <span>Thank you for shopping with ${escapeHtml(settings.store_name)}!</span>
      <span>Printed ${escapeHtml(new Date().toLocaleString('en-NG'))}</span>
    </div>
  `
  openPrintDocument(`${order.order_number} Receipt`, html)
}

export function printShipmentSlip(
  shipment: Shipment,
  linkedOrder: Order | undefined,
  settings: StoreSettings
) {
  const itemRows = linkedOrder?.items.length
    ? linkedOrder.items
        .map(
          (i) => `
          <tr>
            <td>
              <strong>${escapeHtml(i.product_name)}</strong>
              <div class="muted">SKU: ${escapeHtml(i.product_sku)}</div>
            </td>
            <td class="num"><strong>${i.quantity}</strong></td>
          </tr>`
        )
        .join('')
    : `<tr><td colspan="2" class="muted">No linked order line items found.</td></tr>`

  const totalUnits = linkedOrder?.items.reduce((s, i) => s + i.quantity, 0) ?? 0

  const html = `
    ${storeHeader(settings, 'Packing Slip', shipment.shipment_code, `Order: ${shipment.order_number}`)}
    <div class="grid-2">
      <div class="box">
        <p class="box-label">Ship To (Recipient)</p>
        <p style="font-size:14px"><strong>${escapeHtml(shipment.customer_name)}</strong></p>
        <p>${escapeHtml(shipment.address)}</p>
        <p>${escapeHtml(shipment.city)}, ${escapeHtml(shipment.state)}</p>
        <p class="muted" style="margin-top:4px">Tel: ${escapeHtml(shipment.customer_phone || '—')}</p>
      </div>
      <div class="box">
        <p class="box-label">Dispatch &amp; Carrier</p>
        <p>Carrier: <strong>${escapeHtml(shipment.carrier)}</strong></p>
        <p>Tracking #: <strong>${escapeHtml(shipment.tracking_number || 'Pending')}</strong></p>
        <p>ETA: <strong>${escapeHtml(formatShortDate(shipment.estimated_delivery))}</strong></p>
        <p>Shipping Cost: <strong>${escapeHtml(formatNGN(shipment.shipping_cost))}</strong></p>
        <p style="margin-top:6px"><span class="badge">${escapeHtml(shipment.status.replace(/_/g, ' '))}</span></p>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Package Contents</th>
          <th class="num">Quantity</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>
    <div class="totals" style="width:220px">
      <div class="totals-row grand" style="font-size:13px">
        <span>Total Units</span>
        <span>${totalUnits}</span>
      </div>
    </div>
    ${shipment.notes ? `<div class="box" style="margin-top:16px"><p class="box-label">Delivery Instructions</p><p>${escapeHtml(shipment.notes)}</p></div>` : ''}
    <div class="footer">
      <span>Dispatcher Sign-off: _______________________</span>
      <span>Recipient Signature: _______________________</span>
    </div>
  `
  openPrintDocument(`${shipment.shipment_code} Packing Slip`, html)
}

export function printProductDocument(
  product: Product,
  meta: { category: string; supplier: string; warehouse: string },
  settings: StoreSettings,
  isAdmin: boolean
) {
  const imgs = (product.image_urls?.length ? product.image_urls : product.image_url ? [product.image_url] : [])
    .slice(0, 4)
  const imgSection = imgs.length
    ? `<div class="img-grid">${imgs.map((url) => `<img src="${escapeHtml(url)}" alt="${escapeHtml(product.name)}" />`).join('')}</div>`
    : ''

  const profit = product.unit_price - product.wholesale_price
  const margin = product.unit_price > 0 ? ((profit / product.unit_price) * 100).toFixed(1) : '0.0'
  const stockStatus =
    product.current_stock <= 0
      ? 'Out of Stock'
      : product.current_stock <= product.reorder_level
        ? 'Low Stock'
        : 'In Stock'

  const html = `
    ${storeHeader(settings, 'Product Spec Sheet', product.sku, `Updated ${formatShortDate(product.updated_at)}`)}
    <h2 style="margin:0 0 4px;font-size:20px">${escapeHtml(product.name)}</h2>
    <p class="muted" style="margin-bottom:12px">
      SKU: <strong>${escapeHtml(product.sku)}</strong>
      ${product.barcode ? ` • Barcode: <strong>${escapeHtml(product.barcode)}</strong>` : ''}
      • Status: <span class="badge">${escapeHtml(stockStatus)}</span>
    </p>
    ${imgSection}
    <div class="grid-2">
      <div class="box">
        <p class="box-label">Catalog &amp; Location</p>
        <p>Category: <strong>${escapeHtml(meta.category)}</strong></p>
        <p>Supplier: <strong>${escapeHtml(meta.supplier)}</strong></p>
        <p>Warehouse: <strong>${escapeHtml(meta.warehouse)}</strong></p>
        <p>Channel: <strong style="text-transform:capitalize">${escapeHtml(product.channel)}</strong></p>
      </div>
      <div class="box">
        <p class="box-label">Stock &amp; Pricing</p>
        <p>Available Stock: <strong>${product.current_stock} units</strong></p>
        <p>Re-order Level: <strong>${product.reorder_level} units</strong></p>
        <p>Selling Unit Price: <strong>${escapeHtml(formatNGN(product.unit_price))}</strong></p>
        ${
          isAdmin
            ? `<p>Qty Bought (Total): <strong>${product.qty_bought} units</strong></p>
               <p>Wholesale Price: <strong>${escapeHtml(formatNGN(product.wholesale_price))}</strong></p>
               <p>Unit Profit: <strong>${escapeHtml(formatNGN(profit))} (${margin}%)</strong></p>`
            : ''
        }
      </div>
    </div>
    ${product.description ? `<div class="box"><p class="box-label">Description</p><p>${escapeHtml(product.description)}</p></div>` : ''}
    <div class="footer">
      <span>${escapeHtml(settings.store_name)} • Internal Inventory Document</span>
      <span>Printed ${escapeHtml(new Date().toLocaleString('en-NG'))}</span>
    </div>
  `
  openPrintDocument(`${product.sku} Product Sheet`, html)
}

export function printProductsCatalog(
  products: Product[],
  getCategoryName: (id: string) => string,
  getWarehouseName: (id: string) => string,
  settings: StoreSettings,
  isAdmin: boolean
) {
  const rows = products
    .map(
      (p) => `
      <tr>
        <td><strong>${escapeHtml(p.sku)}</strong>${p.barcode ? `<div class="muted">${escapeHtml(p.barcode)}</div>` : ''}</td>
        <td><strong>${escapeHtml(p.name)}</strong><div class="muted">${escapeHtml(getCategoryName(p.category_id))}</div></td>
        <td>${escapeHtml(getWarehouseName(p.warehouse_id))}</td>
        <td class="num">${p.current_stock}</td>
        ${isAdmin ? `<td class="num">${escapeHtml(formatNGN(p.wholesale_price))}</td>` : ''}
        <td class="num"><strong>${escapeHtml(formatNGN(p.unit_price))}</strong></td>
      </tr>`
    )
    .join('')

  const html = `
    ${storeHeader(settings, 'Inventory Sheet', `${products.length} SKUs`, new Date().toLocaleDateString('en-NG', { dateStyle: 'medium' }))}
    <table>
      <thead>
        <tr>
          <th>SKU / Barcode</th>
          <th>Product</th>
          <th>Location</th>
          <th class="num">Stock</th>
          ${isAdmin ? '<th class="num">Wholesale</th>' : ''}
          <th class="num">Unit Price</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="footer">
      <span>${escapeHtml(settings.store_name)}</span>
      <span>Printed ${escapeHtml(new Date().toLocaleString('en-NG'))}</span>
    </div>
  `
  openPrintDocument('NurInventory Catalog Sheet', html)
}

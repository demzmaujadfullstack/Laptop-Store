import jsPDF from 'jspdf';
import 'jspdf-autotable';

export const generateInvoice = (order) => {
  // SAFETY CHECK: Pastikan order ada
  if (!order) {
    console.error('Order data is missing');
    alert('Data pesanan tidak ditemukan');
    return;
  }

  // SAFETY CHECK: Pastikan data user ada
  const userName = order.user?.name || order.address?.recipientName || 'Customer';
  const userEmail = order.user?.email || 'customer@example.com';
  const userPhone = order.address?.phone || order.user?.phone || '-';

  // SAFETY CHECK: Pastikan address ada
  const address = order.address || {
    recipientName: userName,
    phone: userPhone,
    addressLine: '-',
    city: '-',
    province: '-',
    postalCode: '-'
  };

  // SAFETY CHECK: Pastikan orderItems ada
  const orderItems = order.orderItems || [];

  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(20);
  doc.setTextColor(59, 130, 246);
  doc.text('LaptopStore', 105, 20, { align: 'center' });
  
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text('Jl. Raya No. 123, Jakarta', 105, 30, { align: 'center' });
  doc.text('Telp: (021) 1234-5678 | Email: cs@laptopstore.com', 105, 36, { align: 'center' });
  
  // Garis
  doc.setDrawColor(200, 200, 200);
  doc.line(20, 45, 190, 45);
  
  // Title INVOICE
  doc.setFontSize(16);
  doc.setTextColor(0, 0, 0);
  doc.text('INVOICE', 105, 58, { align: 'center' });
  doc.setFontSize(10);
  doc.text(`No. ${order.orderNumber || '-'}`, 105, 66, { align: 'center' });
  
  doc.line(20, 72, 190, 72);
  
  // Customer Info
  let y = 82;
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.text('INFORMASI PELANGGAN', 20, y);
  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.text(`Nama: ${address.recipientName || userName}`, 20, y);
  y += 6;
  doc.text(`Email: ${userEmail}`, 20, y);
  y += 6;
  doc.text(`No. Telepon: ${address.phone || userPhone}`, 20, y);
  y += 6;
  doc.text(`Tanggal Order: ${order.createdAt ? new Date(order.createdAt).toLocaleDateString('id-ID') : '-'}`, 20, y);
  
  y += 10;
  doc.line(20, y, 190, y);
  y += 6;
  
  // Items Table
  doc.setFont('helvetica', 'bold');
  doc.text('DETAIL PESANAN', 20, y);
  y += 6;
  
  const tableData = orderItems.map(item => [
    `${item.product?.name || 'Produk'} (${item.product?.brand || '-'})`,
    item.quantity?.toString() || '0',
    `Rp ${(item.price || 0).toLocaleString('id-ID')}`,
    `Rp ${((item.price || 0) * (item.quantity || 0)).toLocaleString('id-ID')}`
  ]);
  
  if (tableData.length === 0) {
    tableData.push(['Tidak ada item', '0', 'Rp 0', 'Rp 0']);
  }
  
  if (typeof doc.autoTable === 'function') {
    doc.autoTable({
      startY: y,
      head: [['Produk', 'Qty', 'Harga', 'Subtotal']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [59, 130, 246], textColor: [255, 255, 255] },
      margin: { left: 20, right: 20 },
    });
    y = doc.lastAutoTable.finalY + 10;
  } else {
    y += 10;
  }
  
  // Total
  const subtotal = orderItems.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 0), 0);
  const total = subtotal;
  
  doc.setFont('helvetica', 'bold');
  doc.text(`Subtotal: Rp ${subtotal.toLocaleString('id-ID')}`, 140, y);
  y += 6;
  doc.text(`Ongkos Kirim: Gratis`, 140, y);
  y += 8;
  doc.setFontSize(12);
  doc.setTextColor(59, 130, 246);
  doc.text(`TOTAL: Rp ${total.toLocaleString('id-ID')}`, 140, y);
  
  y += 10;
  doc.line(20, y, 190, y);
  y += 6;
  
  // Payment Info
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.text('INFORMASI PEMBAYARAN', 20, y);
  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.text(`Status Pembayaran: ${order.paymentStatus === 'PAID' ? 'LUNAS' : 'BELUM BAYAR'}`, 20, y);
  y += 6;
  doc.text(`Metode Pembayaran: ${order.paymentMethod || '-'}`, 20, y);
  y += 6;
  if (order.trackingNumber) {
    doc.text(`Kurir: ${order.courier || '-'}`, 20, y);
    y += 6;
    doc.text(`No. Resi: ${order.trackingNumber}`, 20, y);
    y += 6;
  }
  
  y += 4;
  doc.line(20, y, 190, y);
  y += 6;
  
  // Shipping Address
  doc.setFont('helvetica', 'bold');
  doc.text('ALAMAT PENGIRIMAN', 20, y);
  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.text(address.addressLine || '-', 20, y);
  y += 6;
  doc.text(`${address.city || '-'}, ${address.province || '-'} - ${address.postalCode || '-'}`, 20, y);
  
  // Footer
  doc.setFontSize(9);
  doc.setTextColor(150, 150, 150);
  doc.text('Terima kasih telah berbelanja di LaptopStore!', 105, 270, { align: 'center' });
  doc.text('✓ Garansi resmi 1 tahun ✓ Free shipping min belanja Rp500.000', 105, 278, { align: 'center' });
  
  // Save PDF
  const fileName = `invoice-${order.orderNumber || Date.now()}.pdf`;
  doc.save(fileName);
};
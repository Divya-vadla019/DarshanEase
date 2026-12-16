import PDFDocument from "pdfkit";
import QRCode from "qrcode";

function fitSingleLineText(
	doc,
	text,
	maxWidth,
	initialSize = 9.5,
	minSize = 7.2,
) {
	const value = String(text ?? "");
	let fontSize = initialSize;
	doc.fontSize(fontSize);

	while (fontSize > minSize && doc.widthOfString(value) > maxWidth) {
		fontSize = Number((fontSize - 0.25).toFixed(2));
		doc.fontSize(fontSize);
	}

	doc.fontSize(fontSize);
	return value;
}

export async function streamTicket(res, booking) {
	const qrBuffer = await QRCode.toBuffer(booking.bookingReference, {
		type: "png",
		width: 220,
		margin: 1,
	});

	const doc = new PDFDocument({
		size: "A4",
		margin: 52,
	});

	res.setHeader("Content-Type", "application/pdf");
	res.setHeader(
		"Content-Disposition",
		`attachment; filename="${booking.bookingReference}.pdf"`,
	);

	doc.on("error", (error) => {
		console.error("Ticket PDF generation failed:", error);
		if (!res.headersSent) {
			res.status(500).end("Unable to generate ticket.");
		} else {
			res.end();
		}
	});

	doc.pipe(res);

	// Page & layout geometry (A4 width = 595.28pt, margins = 52pt each -> 491.28pt width)
	const leftX = 52;
	const contentWidth = doc.page.width - leftX * 2; // 491.28pt
	const rightX = leftX + contentWidth; // 543.28pt
	const labelColWidth = 156;
	const colSplitX = leftX + labelColWidth; // 208pt
	const cellPadX = 10;
	const rowHeight = 23;

	// Subtle warm background tint matching styles.css (#fffdf9)
	doc.save();
	doc.rect(0, 0, doc.page.width, doc.page.height).fill("#fffdf9");
	doc.restore();

	// Header Card / Banner matching styles.css warm aesthetic
	const headerTopY = 48;
	const headerHeight = 68;
	doc
		.roundedRect(leftX, headerTopY, contentWidth, headerHeight, 12)
		.fillAndStroke("#ffffff", "#e4d9cc");

	doc
		.font("Helvetica-Bold")
		.fontSize(22)
		.fillColor("#6b3f16")
		.text("DarshanEase", leftX, headerTopY + 12, {
			width: contentWidth,
			align: "center",
		});

	doc
		.font("Helvetica")
		.fontSize(10.5)
		.fillColor("#57483a")
		.text("Temple Darshan Booking Confirmation", leftX, headerTopY + 41, {
			width: contentWidth,
			align: "center",
		});

	// Table rows
	const slotTime = booking.slot
		? `${booking.slot.startTime} - ${booking.slot.endTime}`
		: "Not available";

	const rows = [
		["Booking reference", booking.bookingReference],
		["Devotee", booking.devoteeName],
		["Phone", booking.devoteePhone],
		["Temple", booking.temple?.name || "Temple"],
		["Darshan category", booking.darshan?.name || "Darshan"],
		[
			"Visit date",
			new Date(booking.visitDate).toLocaleDateString("en-IN", {
				timeZone: "Asia/Kolkata",
			}),
		],
		["Time slot", slotTime],
		["Ticket quantity", String(booking.quantity)],
		["Price per ticket", `INR ${Number(booking.unitPrice).toFixed(2)}`],
		["Convenience fee", `INR ${Number(booking.convenienceFee).toFixed(2)}`],
		["Total amount", `INR ${Number(booking.totalAmount).toFixed(2)}`],
		["Booking status", String(booking.status || "").toUpperCase()],
		["Payment mode", "DEMO - NO REAL PAYMENT"],
		["Payment status", booking.paymentStatus],
	];

	const tableTopY = headerTopY + headerHeight + 16;
	const tableHeight = rows.length * rowHeight;

	// Outer box fill & border
	doc
		.rect(leftX, tableTopY, contentWidth, tableHeight)
		.fillAndStroke("#ffffff", "#d8c4a7");

	// Vertical column divider line separating label column and value column
	doc
		.moveTo(colSplitX, tableTopY)
		.lineTo(colSplitX, tableTopY + tableHeight)
		.lineWidth(0.8)
		.strokeColor("#d8c4a7")
		.stroke();

	const labelMaxWidth = labelColWidth - cellPadX * 2;
	const valueMaxWidth = contentWidth - labelColWidth - cellPadX * 2;

	rows.forEach(([label, value], index) => {
		const rowY = tableTopY + index * rowHeight;
		const isTotalRow = label === "Total amount";
		const isStatusRow = label === "Booking status";

		// Alternating warm tint or highlight on total row
		if (isTotalRow) {
			doc
				.rect(leftX + 0.5, rowY + 0.5, contentWidth - 1, rowHeight - 1)
				.fill("#faf5ee");
		} else if (index % 2 === 1) {
			doc
				.rect(leftX + 0.5, rowY + 0.5, contentWidth - 1, rowHeight - 1)
				.fill("#fffdf9");
		}

		// Horizontal row divider line
		if (index > 0) {
			doc
				.moveTo(leftX, rowY)
				.lineTo(rightX, rowY)
				.lineWidth(0.75)
				.strokeColor("#e6d7c3")
				.stroke();
		}

		// Left column: Label (single line, vertically centered)
		doc.font("Helvetica-Bold").fillColor("#57483a");
		const safeLabel = fitSingleLineText(doc, label, labelMaxWidth, 9.2, 7.5);
		const labelTextY = rowY + (rowHeight - doc.currentLineHeight()) / 2;
		doc.text(safeLabel, leftX + cellPadX, labelTextY, {
			lineBreak: false,
		});

		// Right column: Value (single line, vertically centered, auto-scaled if long)
		doc
			.font(isTotalRow || isStatusRow ? "Helvetica-Bold" : "Helvetica")
			.fillColor(isTotalRow ? "#6b3f16" : isStatusRow ? "#287343" : "#28231e");

		const initialValueSize = isTotalRow ? 10 : 9.3;
		const safeValue = fitSingleLineText(
			doc,
			value,
			valueMaxWidth,
			initialValueSize,
			7.2,
		);
		const valueTextY = rowY + (rowHeight - doc.currentLineHeight()) / 2;

		doc.text(safeValue, colSplitX + cellPadX, valueTextY, {
			lineBreak: false,
		});
	});

	// Re-stroke outer border cleanly over row fills
	doc
		.rect(leftX, tableTopY, contentWidth, tableHeight)
		.lineWidth(1)
		.strokeColor("#c9ad88")
		.stroke();

	// QR & footer block centered within the full content width
	const qrSize = 126;
	const qrBoxPadding = 10;
	const qrCardWidth = qrSize + qrBoxPadding * 2;
	const qrX = leftX + (contentWidth - qrCardWidth) / 2;
	const qrY = tableTopY + tableHeight + 16;

	doc
		.roundedRect(qrX, qrY, qrCardWidth, qrCardWidth, 10)
		.fillAndStroke("#ffffff", "#e4d9cc");

	doc.image(qrBuffer, qrX + qrBoxPadding, qrY + qrBoxPadding, {
		width: qrSize,
		height: qrSize,
	});

	doc
		.font("Helvetica")
		.fontSize(9)
		.fillColor("#796b5c")
		.text(
			"Present this confirmation at the temple. The QR code contains your booking reference.",
			leftX,
			qrY + qrCardWidth + 10,
			{
				width: contentWidth,
				align: "center",
			},
		);

	doc.end();
}

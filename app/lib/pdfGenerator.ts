import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

interface Column {
    header: string
    dataKey: string
}

interface PDFOptions {
    title: string
    columns: Column[]
    data: any[]
    fileName: string
    orientation?: 'portrait' | 'landscape'
}

interface DetailedPDFOptions {
    title: string
    items: any[]
    fields: { label: string; key: string | ((item: any) => string) }[]
    fileName: string
}

export function generatePDF({ title, columns, data, fileName, orientation = 'portrait' }: PDFOptions) {
    const doc = new jsPDF({
        orientation: orientation,
        unit: 'mm',
        format: 'a4'
    })

    const pageWidth = doc.internal.pageSize.getWidth()

    doc.setFontSize(16)
    doc.text(title, pageWidth / 2, 15, { align: 'center' })

    doc.setFontSize(10)
    const currentDate = new Date().toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    })
    doc.text(`Fecha: ${currentDate}`, pageWidth / 2, 22, { align: 'center' })

    autoTable(doc, {
        startY: 30,
        head: [columns.map(col => col.header)],
        body: data.map(row => columns.map(col => row[col.dataKey] || '')),
        styles: {
            fontSize: 9,
            cellPadding: 3
        },
        headStyles: {
            fillColor: [200, 200, 200],
            textColor: [0, 0, 0],
            fontStyle: 'bold'
        },
        margin: { top: 30 }
    })

    doc.save(fileName)
}

export function generateDetailedPDF({ title, items, fields, fileName }: DetailedPDFOptions) {
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    })

    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()
    const margin = 15
    let yPosition = margin

    doc.setFontSize(16)
    doc.text(title, pageWidth / 2, yPosition, { align: 'center' })
    yPosition += 7

    doc.setFontSize(10)
    const currentDate = new Date().toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    })
    doc.text(`Fecha: ${currentDate}`, pageWidth / 2, yPosition, { align: 'center' })
    yPosition += 10

    items.forEach((item, index) => {
        if (yPosition > pageHeight - 40) {
            doc.addPage()
            yPosition = margin
        }

        doc.setFontSize(11)
        doc.setFont('helvetica', 'bold')
        doc.text(`Registro ${index + 1}`, margin, yPosition)
        yPosition += 7

        fields.forEach(field => {
            if (yPosition > pageHeight - 15) {
                doc.addPage()
                yPosition = margin
            }

            doc.setFontSize(9)
            doc.setFont('helvetica', 'bold')
            doc.text(`${field.label}:`, margin, yPosition)

            doc.setFont('helvetica', 'normal')
            const value = typeof field.key === 'function' ? field.key(item) : (item[field.key] || 'N/A')
            const lines = doc.splitTextToSize(String(value), pageWidth - margin * 2 - 30)
            doc.text(lines, margin + 30, yPosition)
            yPosition += lines.length * 5
        })

        yPosition += 5
        doc.setDrawColor(200, 200, 200)
        doc.line(margin, yPosition, pageWidth - margin, yPosition)
        yPosition += 5
    })

    doc.save(fileName)
}

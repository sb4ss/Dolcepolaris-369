const ThermalPrinter = require("node-thermal-printer").printer;
const PrinterTypes = require("node-thermal-printer").types;

class PrinterService {
    constructor() {
        this.printerName = null; // Detect printer name or let user configure it later
    }

    async getPrinters() {
        try {
            const { exec } = require('child_process');
            return new Promise((resolve, reject) => {
                exec('wmic printer get name', (error, stdout, stderr) => {
                    if (error) {
                        return reject(error);
                    }
                    const printers = stdout.split('\n')
                        .map(line => line.trim())
                        .filter(line => line.length > 0 && line.toLowerCase() !== 'name');
                    resolve(printers);
                });
            });
        } catch (error) {
            console.error("Error fetching printers", error);
            return [];
        }
    }

    async printReceipt(pedido, detalles, formatCOP) {
        if (!this.printerName) {
            console.error("No printer strictly configured.");
            return false;
        }

        try {
            // Utilizamos la ruta cruda SMB de localhost. Requiere que la impresora esté Compartida en Windows.
            let printer = new ThermalPrinter({
                type: PrinterTypes.EPSON,
                interface: `//localhost/${this.printerName}`,
                characterSet: 'SLOVENIA',
                removeSpecialCharacters: false,
                lineCharacter: "=",
                options: {
                    timeout: 5000
                }
            });

            printer.alignCenter();
            printer.bold(true);
            printer.println("Heladería 369");
            printer.bold(false);
            printer.println(`Ticket de Venta #${pedido.id}`);

            const dateStr = new Date(pedido.fecha ? pedido.fecha + 'Z' : Date.now())
                .toLocaleString('es-CO', { timeZone: 'America/Bogota' });
            printer.println(`Fecha: ${dateStr}`);

            if (pedido.mesa_id) {
                printer.println(`Mesa ID: ${pedido.mesa_id}`); // We would ideally pass mesa number
            } else {
                printer.println("Venta: Público General");
            }

            printer.drawLine();

            // Table Header (approx 32 chars on 58mm printer usually)
            printer.tableCustom([
                { text: "Cant", align: "LEFT", width: 0.15 },
                { text: "Producto", align: "LEFT", width: 0.50 },
                { text: "Sub", align: "RIGHT", width: 0.30 }
            ]);

            // Table Body
            detalles.forEach(det => {
                printer.tableCustom([
                    { text: det.cantidad.toString(), align: "LEFT", width: 0.15 },
                    { text: det.nombre, align: "LEFT", width: 0.50 },
                    { text: formatCOP(det.subtotal), align: "RIGHT", width: 0.30 }
                ]);
            });

            printer.drawLine();

            printer.alignRight();
            printer.bold(true);
            printer.println(`TOTAL: ${formatCOP(pedido.total)}`);
            printer.bold(false);

            printer.drawLine();
            printer.alignCenter();
            printer.println("¡Gracias por su compra!");
            printer.println("Vuelva pronto");

            printer.cut();

            const fs = require('fs');
            const path = require('path');
            const { exec } = require('child_process');

            return new Promise((resolve, reject) => {
                try {
                    const buffer = printer.getBuffer();
                    const tempFilePath = path.join(__dirname, '..', `ticket_temp_${pedido.id}.bin`);

                    // Guardar el buffer crudo en un archivo
                    fs.writeFileSync(tempFilePath, buffer);

                    // Ejecutar el comando nativo de Windows (Raw Print)
                    // Funciona copiando comandos ESC/POS binarios directamente a un recurso compartido de red SMB
                    const printCommand = `copy /b "${tempFilePath}" "\\\\localhost\\${this.printerName}"`;

                    console.log(`Ejecutando impresión nativa: ${printCommand}`);

                    exec(printCommand, (error, stdout, stderr) => {
                        // Limpiamos el archivo temporal
                        try { fs.unlinkSync(tempFilePath); } catch (e) { }

                        if (error) {
                            console.error("\n[!] Error nativo de impresión Windows:", error.message);
                            console.error("-> Verifica que el nombre de la impresora sea exacto y ESTÉ COMPARTIDA.\n");
                            reject(error);
                        } else {
                            console.log("Impresión exitosa (Native Raw Copy).");
                            resolve(true);
                        }
                    });
                } catch (e) {
                    console.error("Error al generar el buffer binario:", e);
                    reject(e);
                }
            });
        } catch (error) {
            console.error("Print failed:", error);
            throw error; // Lanzar para que el controlador lo capture
        }
    }
}

module.exports = new PrinterService();

import { exportService } from "./export.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiError } from "../../utils/ApiError.js";

export const handleExport = asyncHandler(async (req, res) => {
  const { type, format = "csv" } = req.query;

  if (!type) {
    throw new ApiError(400, "Export 'type' query parameter is required (e.g. rankings, students, repositories, commits)");
  }

  const exportData = await exportService.fetchExportData(type, req.query);

  const cleanFormat = format.toLowerCase();

  switch (cleanFormat) {
    case "csv": {
      const csv = exportService.generateCsv(exportData);
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${exportData.filename}.csv"`);
      return res.status(200).send(csv);
    }

    case "xlsx":
    case "excel": {
      const buffer = await exportService.generateXlsx(exportData);
      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
      res.setHeader("Content-Disposition", `attachment; filename="${exportData.filename}.xlsx"`);
      return res.status(200).send(buffer);
    }

    case "json": {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${exportData.filename}.json"`);
      return res.status(200).json({
        title: exportData.title,
        exportedAt: new Date().toISOString(),
        totalRows: exportData.rows.length,
        data: exportData.rows,
      });
    }

    case "pdf": {
      const pdfBuffer = await exportService.generatePdf(exportData);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${exportData.filename}.pdf"`);
      return res.status(200).send(pdfBuffer);
    }

    default:
      throw new ApiError(400, `Unsupported export format: ${format}. Use csv, xlsx, json, or pdf.`);
  }
});

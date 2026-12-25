"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  CSV_TEMPLATE,
  MAX_CSV_BYTES,
  type CsvImportApplyResult,
  type CsvImportPreview,
} from "@/lib/admin/csv-import";
import { confirmCsvImportAction, previewCsvImportAction } from "@/lib/admin/csv-import-actions";
import { formatINR } from "@/lib/money";

const actionBadge = {
  create_draft: { label: "New draft", variant: "new" as const },
  update_existing: { label: "Update", variant: "eco" as const },
  skip_existing: { label: "Skip", variant: "handmade" as const },
  error: { label: "Error", variant: "sale" as const },
};

export function CsvImportClient() {
  const router = useRouter();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = React.useTransition();

  const [fileName, setFileName] = React.useState<string | null>(null);
  const [csvText, setCsvText] = React.useState<string>("");
  const [updateExisting, setUpdateExisting] = React.useState(false);
  const [preview, setPreview] = React.useState<CsvImportPreview | null>(null);
  const [importResult, setImportResult] = React.useState<CsvImportApplyResult | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const downloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "gatistwam-products-template.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const runPreview = (text: string, shouldUpdate: boolean) => {
    setError(null);
    setImportResult(null);

    startTransition(async () => {
      try {
        const result = await previewCsvImportAction(text, shouldUpdate);
        setPreview(result);
        if (result.fatalError) {
          setError(result.fatalError);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not preview CSV.");
      }
    });
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);
    setPreview(null);
    setImportResult(null);

    if (file.size > MAX_CSV_BYTES) {
      setError("CSV file exceeds the 1 MB limit.");
      return;
    }

    const text = await file.text();
    setFileName(file.name);
    setCsvText(text);
    runPreview(text, updateExisting);
  };

  const handleToggleUpdate = (checked: boolean) => {
    setUpdateExisting(checked);
    if (csvText) {
      runPreview(csvText, checked);
    }
  };

  const handleConfirmImport = () => {
    if (!csvText || !preview || !preview.ok) return;

    startTransition(async () => {
      const outcome = await confirmCsvImportAction({ csvText, updateExisting });
      if (!outcome.ok) {
        setError(outcome.error);
        toast.error(outcome.error);
        return;
      }

      setImportResult(outcome.result);
      toast.success("CSV import completed.");
      router.refresh();
    });
  };

  const actionableCount = preview
    ? preview.summary.createDraft + preview.summary.updateExisting
    : 0;

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-heading text-lg font-semibold text-primary">
              1. Prepare &amp; upload CSV
            </h2>
            <p className="text-sm text-muted-foreground">
              One row per variant, grouped by <code>product_slug</code>. Prices in rupees (₹), no
              image columns. Max 1 MB / 500 rows / 200 products.
            </p>
          </div>
          <Button type="button" variant="outline" onClick={downloadTemplate}>
            <Download className="size-4" aria-hidden="true" />
            <span>Download template</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            id="csv-import-file"
            type="file"
            accept=".csv,text/csv"
            onChange={(event) => void handleFileChange(event)}
            className="sr-only"
            aria-label="Choose CSV file"
          />
          <Button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isPending}
          >
            <Upload className="size-4" aria-hidden="true" />
            <span>Choose CSV file</span>
          </Button>
          {fileName && (
            <span className="inline-flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
              <FileSpreadsheet className="size-4 shrink-0" aria-hidden="true" />
              <span className="break-all">{fileName}</span>
            </span>
          )}
        </div>

        <div className="flex items-start gap-3 pt-1">
          <Checkbox
            id="csv-update-existing"
            className="mt-0.5 shrink-0"
            checked={updateExisting}
            onCheckedChange={(checked) => handleToggleUpdate(checked === true)}
            disabled={isPending}
          />
          <Label htmlFor="csv-update-existing" className="min-w-0 cursor-pointer text-sm leading-snug">
            Update existing products (blank cells and unlisted variants stay unchanged)
          </Label>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive"
          >
            {error}
          </div>
        )}
      </section>

      {preview && !preview.fatalError && (
        <section className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-heading text-lg font-semibold text-primary">
                2. Preview ({preview.totalRows} rows)
              </h2>
              <p className="text-xs text-muted-foreground">
                Nothing has been saved yet. New products are always created as{" "}
                <strong>draft</strong>.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge variant="new">{preview.summary.createDraft} new draft</Badge>
              <Badge variant="eco">{preview.summary.updateExisting} update</Badge>
              <Badge variant="handmade">{preview.summary.skipExisting} skip</Badge>
              {preview.summary.errorProducts > 0 && (
                <Badge variant="sale">{preview.summary.errorProducts} error</Badge>
              )}
            </div>
          </div>

          {preview.rowErrors.length > 0 && (
            <div
              role="alert"
              className="space-y-2 rounded-md border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive"
            >
              <p className="font-semibold">
                Fix these {preview.rowErrors.length} error(s) before importing:
              </p>
              <ul className="list-disc space-y-1 pl-5 text-xs break-words">
                {preview.rowErrors.map((err, idx) => (
                  <li key={`${err.rowNumber}-${err.field}-${idx}`}>
                    Row {err.rowNumber} ({err.field}): {err.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <ul aria-label="Import preview products" className="space-y-3">
            {preview.products.map((group) => {
              const badge = actionBadge[group.action];
              return (
                <li
                  key={group.slug}
                  className="space-y-2 rounded-md border border-border bg-background p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-base font-semibold text-primary">
                      {group.name}
                    </h3>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                    <span className="min-w-0 break-all font-mono text-xs text-muted-foreground">
                      {group.slug} · rows {group.rowNumbers.join(", ")} · status:{" "}
                      {group.finalStatus}
                    </span>
                  </div>

                  {group.warnings.map((warning) => (
                    <p key={warning} className="text-xs font-medium text-muted-foreground">
                      Note: {warning}
                    </p>
                  ))}

                  {group.errors.length > 0 && (
                    <ul className="list-disc pl-5 text-xs text-destructive">
                      {group.errors.map((err, idx) => (
                        <li key={idx}>
                          Row {err.rowNumber} ({err.field}): {err.message}
                        </li>
                      ))}
                    </ul>
                  )}

                  {group.variants.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-border text-muted-foreground">
                            <th className="py-1.5 pr-3 font-medium">SKU</th>
                            <th className="py-1.5 pr-3 font-medium">Label</th>
                            <th className="py-1.5 pr-3 font-medium">Price</th>
                            <th className="py-1.5 pr-3 font-medium">MRP</th>
                            <th className="py-1.5 pr-3 font-medium">Stock</th>
                            <th className="py-1.5 font-medium">State</th>
                          </tr>
                        </thead>
                        <tbody>
                          {group.variants.map((variant, idx) => (
                            <tr key={`${variant.sku}-${idx}`} className="border-b border-border/50">
                              <td className="py-1.5 pr-3 font-mono">{variant.sku}</td>
                              <td className="py-1.5 pr-3">{variant.label}</td>
                              <td className="py-1.5 pr-3">
                                {variant.pricePaise !== null ? formatINR(variant.pricePaise) : "—"}
                              </td>
                              <td className="py-1.5 pr-3">
                                {variant.mrpPaise !== null ? formatINR(variant.mrpPaise) : "—"}
                              </td>
                              <td className="py-1.5 pr-3">{variant.stock}</td>
                              <td className="py-1.5">
                                {variant.isActive ? "Active" : "Inactive"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              onClick={handleConfirmImport}
              loading={isPending}
              disabled={isPending || !preview.ok || actionableCount === 0}
            >
              Confirm import ({actionableCount})
            </Button>
          </div>
        </section>
      )}

      {importResult && (
        <section
          role="status"
          className="space-y-3 rounded-lg border border-border bg-card p-4 sm:p-5"
        >
          <h2 className="font-heading text-lg font-semibold text-primary">Import complete</h2>
          <p className="text-sm text-foreground">
            Created drafts: <strong>{importResult.createdDrafts}</strong> · Updated:{" "}
            <strong>{importResult.updated}</strong> · Skipped:{" "}
            <strong>{importResult.skipped}</strong> · Failed:{" "}
            <strong>{importResult.failed.length}</strong>
          </p>
          {importResult.failed.length > 0 && (
            <ul className="list-disc pl-5 text-xs text-destructive">
              {importResult.failed.map((item) => (
                <li key={item.slug}>
                  {item.slug}: {item.error}
                </li>
              ))}
            </ul>
          )}
          <div>
            <Button asChild variant="outline">
              <Link href="/admin/products">Back to products</Link>
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}

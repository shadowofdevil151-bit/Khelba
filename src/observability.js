import "dotenv/config";

// Default to a no-op function to prevent crashes if OTEL is disabled
let sdkShutdown = async () => {};

// CRITICAL 1GB RAM OPTIMIZATION:
// Only load OpenTelemetry packages if it is explicitly NOT disabled.
// This prevents ~80MB+ of memory overhead on the Azure B1s VM.
if (process.env.OTEL_SDK_DISABLED !== 'true') {
    const { NodeSDK } = await import("@opentelemetry/sdk-node");
    const { OTLPLogExporter } = await import("@opentelemetry/exporter-logs-otlp-http");
    const { OTLPMetricExporter } = await import("@opentelemetry/exporter-metrics-otlp-http");
    const { HttpInstrumentation } = await import("@opentelemetry/instrumentation-http");
    const { PinoInstrumentation } = await import("@opentelemetry/instrumentation-pino");
    const { RuntimeNodeInstrumentation } = await import("@opentelemetry/instrumentation-runtime-node");
    const { BatchLogRecordProcessor } = await import("@opentelemetry/sdk-logs");
    const { PeriodicExportingMetricReader } = await import("@opentelemetry/sdk-metrics");

    const sdk = new NodeSDK({
        serviceName: process.env.OTEL_SERVICE_NAME || process.env.PROCESS_TYPE || "khelba",
        logRecordProcessors: [
            new BatchLogRecordProcessor({
                exporter: new OTLPLogExporter()
            })
        ],
        metricReaders: [
            new PeriodicExportingMetricReader({
                exporter: new OTLPMetricExporter(),
                exportIntervalMillis: 10000
            })
        ],
        instrumentations: [
            new HttpInstrumentation(),
            new PinoInstrumentation({ disableLogSending: false }),
            new RuntimeNodeInstrumentation()
        ]
    });
    
    sdk.start();
    sdkShutdown = () => sdk.shutdown();
}

export const shutdownTelemetry = sdkShutdown;
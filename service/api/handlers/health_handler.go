package handlers

import (
	"log/slog"
	"net/http"

	healthpkg "github.com/henok321/knobel-manager-service/api/health"
	"github.com/henok321/knobel-manager-service/gen/health"
)

type HealthHandler struct {
	healthService *healthpkg.Service
	commit        string
}

func NewHealthHandler(healthService *healthpkg.Service, commit string) *HealthHandler {
	return &HealthHandler{
		healthService: healthService,
		commit:        commit,
	}
}

var _ health.ServerInterface = (*HealthHandler)(nil)

func (h *HealthHandler) LivenessCheck(writer http.ResponseWriter, request *http.Request) {
	slog.DebugContext(request.Context(), "Handle liveness check")

	writeJSON(request.Context(), writer, http.StatusOK, health.HealthCheckResponse{Status: "pass"})
}

func (h *HealthHandler) ReadinessCheck(writer http.ResponseWriter, request *http.Request) {
	slog.DebugContext(request.Context(), "Handle readiness check")

	response := h.healthService.Readiness(request.Context())

	statusCode := http.StatusOK
	if response.Status != health.HealthCheckDetailedResponseStatusPass {
		statusCode = http.StatusServiceUnavailable
		slog.WarnContext(request.Context(), "Readiness check failed",
			"status", response.Status,
			"checks", response.Checks)
	}

	writeJSON(request.Context(), writer, statusCode, response)
}

func (h *HealthHandler) GetVersion(writer http.ResponseWriter, request *http.Request) {
	slog.DebugContext(request.Context(), "Handle version request")

	writeJSON(request.Context(), writer, http.StatusOK, health.VersionResponse{Commit: h.commit})
}

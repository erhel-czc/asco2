const local_API_BASE = window.location.origin;
const statusNode = document.getElementById("report-status");
const titleNode = document.getElementById("report-title");
const subtitleNode = document.getElementById("report-subtitle");
const tabButtons = document.querySelectorAll(".report-tab");
const panels = document.querySelectorAll(".report-panel");
const pathParts = window.location.pathname.split("/");
const associationId = Number(pathParts[2]);
const reportId = Number(pathParts[4]);

tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
        const tab = button.dataset.tab;

        tabButtons.forEach((otherButton) => {
            otherButton.setAttribute("aria-selected", String(otherButton === button));
        });

        panels.forEach((panel) => {
            panel.hidden = panel.dataset.panel !== tab;
        });
    });
});

async function fetchReport() {
    const response = await fetch(`${local_API_BASE}/associations/${associationId}/reports/${reportId}`, {
        method: "GET",
        credentials: "same-origin",
    });

    if (response.status === 401) {
        window.location.href = "/login";
        return null;
    }

    if (response.status === 403) {
        statusNode.textContent = "Vous n'avez pas accès à ce bilan.";
        return null;
    }

    if (response.status === 404) {
        statusNode.textContent = "Bilan introuvable.";
        return null;
    }

    if (!response.ok) {
        throw new Error("failed_to_load_report");
    }

    return response.json();
}

function renderGlobalPanel(report) {
    const panel = document.querySelector('[data-panel="global"]');
    const total = (
        report.food_carbon_footprint
        + report.transport_carbon_footprint
        + report.stuff_carbon_footprint
    ).toFixed(2);

    panel.innerHTML = `
        <p>Empreinte carbone totale estimée : <strong>${total} kgCO₂e</strong></p>
        <ul>
            <li>Nourriture : ${report.food_carbon_footprint.toFixed(2)} kgCO₂e</li>
            <li>Transport : ${report.transport_carbon_footprint.toFixed(2)} kgCO₂e</li>
            <li>Biens : ${report.stuff_carbon_footprint.toFixed(2)} kgCO₂e</li>
        </ul>
    `;
}

function renderCategoryPanel(tab, value) {
    const panel = document.querySelector(`[data-panel="${tab}"]`);
    panel.innerHTML = `<p>Empreinte carbone estimée : <strong>${value.toFixed(2)} kgCO₂e</strong></p>`;
}

function renderReport(report) {
    statusNode.textContent = "";
    titleNode.textContent = `Bilan : ${report.report_title}`;
    subtitleNode.textContent = report.report_description || "Détail du bilan carbone.";

    renderGlobalPanel(report);
    renderCategoryPanel("nourriture", report.food_carbon_footprint);
    renderCategoryPanel("transport", report.transport_carbon_footprint);
    renderCategoryPanel("biens", report.stuff_carbon_footprint);
    document.querySelector('[data-panel="autres"]').innerHTML =
        "<p>Aucune donnée pour cette catégorie pour le moment.</p>";
}

async function loadReportPage() {
    if (!Number.isFinite(associationId) || !Number.isFinite(reportId)) {
        statusNode.textContent = "Bilan invalide.";
        return;
    }

    const report = await fetchReport();

    if (report === null) {
        return;
    }

    renderReport(report);
}

loadReportPage().catch(() => {
    statusNode.textContent = "Impossible de charger ce bilan pour le moment.";
});

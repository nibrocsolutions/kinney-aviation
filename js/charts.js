(() => {
  const TRADITIONAL = {
    labor: 1850,
    partsMarkup: 420,
    ferryOut: 650,
    ferryBack: 650,
    hangarTransient: 280,
    downtimeDays: 9,
  };

  const NOR = {
    labor: 1650,
    partsMarkup: 280,
    ferryOut: 0,
    ferryBack: 180,
    hangarTransient: 90,
    downtimeDays: 4,
  };

  function utilizationFactor(hours) {
    return 0.85 + hours / 500;
  }

  function cycleCosts(hours) {
    const u = utilizationFactor(hours);
    const traditional =
      (TRADITIONAL.labor +
        TRADITIONAL.partsMarkup +
        TRADITIONAL.ferryOut +
        TRADITIONAL.ferryBack +
        TRADITIONAL.hangarTransient) *
      u;
    const nor =
      (NOR.labor +
        NOR.partsMarkup +
        NOR.ferryOut +
        NOR.ferryBack +
        NOR.hangarTransient) *
      u;
    return { traditional, nor, save: traditional - nor };
  }

  function savingsBreakdown(hours) {
    const u = utilizationFactor(hours);
    return {
      Ferry: (TRADITIONAL.ferryOut + TRADITIONAL.ferryBack - NOR.ferryOut - NOR.ferryBack) * u,
      "Parts markup": (TRADITIONAL.partsMarkup - NOR.partsMarkup) * u,
      Labor: (TRADITIONAL.labor - NOR.labor) * u,
      Hangar: (TRADITIONAL.hangarTransient - NOR.hangarTransient) * u,
    };
  }

  function fiveYearSeries(hours) {
    const { traditional, nor } = cycleCosts(hours);
    const midT = traditional * 0.55;
    const midN = nor * 0.55;
    const t = [];
    const n = [];
    let ct = 0;
    let cn = 0;
    for (let y = 1; y <= 5; y++) {
      const isAnnualHeavy = y % 2 === 1;
      ct += isAnnualHeavy ? traditional : midT;
      cn += isAnnualHeavy ? nor : midN;
      t.push(Math.round(ct));
      n.push(Math.round(cn));
    }
    return { traditional: t, nor: n };
  }

  const money = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });

  const ink = "#121417";
  const copper = "#b8733a";
  const gold = "#c4a35a";
  const steel = "#5c6670";
  const soft = "#8f9aa5";

  Chart.defaults.font.family = '"Montserrat", system-ui, sans-serif';
  Chart.defaults.color = steel;

  let chartCycle;
  let chartFive;
  let chartBreak;
  let chartDown;

  function destroy(chart) {
    if (chart) chart.destroy();
  }

  function render(hours) {
    const { traditional, nor, save } = cycleCosts(hours);
    const five = fiveYearSeries(hours);
    const breakdown = savingsBreakdown(hours);
    const daysSaved = TRADITIONAL.downtimeDays - NOR.downtimeDays;

    document.getElementById("summary-save").textContent = money.format(save);
    document.getElementById("summary-five").textContent = money.format(
      five.traditional[4] - five.nor[4]
    );
    document.getElementById("summary-days").textContent = String(daysSaved);

    destroy(chartCycle);
    chartCycle = new Chart(document.getElementById("chart-cycle"), {
      type: "bar",
      data: {
        labels: ["Traditional shop + ferry", "Nor Aviation"],
        datasets: [
          {
            label: "Cost per cycle",
            data: [Math.round(traditional), Math.round(nor)],
            backgroundColor: [soft, copper],
            borderRadius: 2,
            barPercentage: 0.55,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => money.format(ctx.parsed.y),
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (v) => "$" + Number(v).toLocaleString(),
            },
            grid: { color: "rgba(18,20,23,0.06)" },
          },
          x: { grid: { display: false } },
        },
      },
    });

    destroy(chartFive);
    chartFive = new Chart(document.getElementById("chart-five-year"), {
      type: "line",
      data: {
        labels: ["Year 1", "Year 2", "Year 3", "Year 4", "Year 5"],
        datasets: [
          {
            label: "Traditional",
            data: five.traditional,
            borderColor: soft,
            backgroundColor: "rgba(143,154,165,0.16)",
            fill: true,
            tension: 0.28,
            pointRadius: 4,
          },
          {
            label: "Nor Aviation",
            data: five.nor,
            borderColor: ink,
            backgroundColor: "rgba(184,115,58,0.1)",
            fill: true,
            tension: 0.28,
            pointRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${money.format(ctx.parsed.y)}`,
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (v) => "$" + Number(v).toLocaleString(),
            },
            grid: { color: "rgba(18,20,23,0.06)" },
          },
          x: { grid: { display: false } },
        },
      },
    });

    destroy(chartBreak);
    const breakLabels = Object.keys(breakdown);
    const breakValues = Object.values(breakdown).map((v) => Math.round(v));
    chartBreak = new Chart(document.getElementById("chart-breakdown"), {
      type: "doughnut",
      data: {
        labels: breakLabels,
        datasets: [
          {
            data: breakValues,
            backgroundColor: [ink, soft, copper, gold],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: "bottom" },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.label}: ${money.format(ctx.parsed)}`,
            },
          },
        },
      },
    });

    destroy(chartDown);
    chartDown = new Chart(document.getElementById("chart-downtime"), {
      type: "bar",
      data: {
        labels: ["Traditional", "Nor Aviation"],
        datasets: [
          {
            label: "Days",
            data: [TRADITIONAL.downtimeDays, NOR.downtimeDays],
            backgroundColor: [soft, copper],
            borderRadius: 2,
            barPercentage: 0.55,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.parsed.x} days`,
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: { stepSize: 1 },
            grid: { color: "rgba(18,20,23,0.06)" },
          },
          y: { grid: { display: false } },
        },
      },
    });
  }

  function init() {
    if (typeof Chart === "undefined") return;

    const buttons = document.querySelectorAll(".range-btn");
    let hours = 100;

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        buttons.forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        hours = Number(btn.dataset.hours);
        render(hours);
      });
    });

    render(hours);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

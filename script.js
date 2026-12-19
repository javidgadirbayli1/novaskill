const months = ["Июнь", "Июль", "Август"];

const warmData = [92, 127, 176];
const hotData = [9, 14, 18];

const monthSelect = document.getElementById("monthSelect");
const metricSelect = document.getElementById("metricSelect");

const warmMetric = document.getElementById("warmMetric");
const hotMetric = document.getElementById("hotMetric");

// Исходные данные задания

const AVERAGE_CONTACTS = 420;
const PEAK_CONTACTS = 690;
const PEAK_HOT_CONTACTS = 86;

const PEAK_WORKLOAD = 45;
const MANAGER_HOURS = 7;
const SHIFTS_PER_WEEK = 5;
const DEPARTMENT_DAYS = 7;
const OUTSOURCER_STAFF = 12;

// График спроса

const chart = new Chart(
    document.getElementById("demandChart"),
    {
        type: "line",
        data: {
            labels: months,
            datasets: [
                {
                    label: "Тёплые контакты / день",
                    data: warmData,
                    borderColor: "#36b9a5",
                    backgroundColor: "rgba(54,185,165,0.12)",
                    borderWidth: 3,
                    tension: 0.35,
                    fill: true,
                    pointRadius: 5
                },
                {
                    label: "Горячие заявки / день",
                    data: hotData,
                    borderColor: "#526fe5",
                    backgroundColor: "rgba(82,111,229,0.08)",
                    borderWidth: 3,
                    tension: 0.35,
                    fill: false,
                    pointRadius: 5
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                intersect: false,
                mode: "index"
            },
            plugins: {
                legend: {
                    position: "top",
                    align: "end"
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: "#edf0f5"
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    }
);

// Переключение месяца

function updateMonth() {
    const index = Number(monthSelect.value);

    warmMetric.textContent = warmData[index];
    hotMetric.textContent = hotData[index];
}

monthSelect.addEventListener("change", updateMonth);

// Переключение показателей

function updateMetric() {
    const selected = metricSelect.value;

    chart.data.datasets[0].hidden =
        selected === "hot";

    chart.data.datasets[1].hidden =
        selected === "warm";

    chart.update();
}

metricSelect.addEventListener("change", updateMetric);

// Модель расчёта штата

const loadScenario = document.getElementById("loadScenario");
const dailyWorkload = document.getElementById("dailyWorkload");
const productiveHours = document.getElementById("productiveHours");
const reserve = document.getElementById("reserve");

function updateScenario() {
    if (loadScenario.value === "average") {
        dailyWorkload.value =
            (PEAK_WORKLOAD * AVERAGE_CONTACTS / PEAK_CONTACTS)
                .toFixed(1);
    }

    if (loadScenario.value === "peak") {
        dailyWorkload.value = PEAK_WORKLOAD;
    }

    calculateStaff();
}

loadScenario.addEventListener("change", updateScenario);

[dailyWorkload, productiveHours, reserve].forEach(element => {
    element.addEventListener("input", () => {
        if (element === dailyWorkload) {
            loadScenario.value = "custom";
        }

        calculateStaff();
    });
});

document.getElementById("calculateBtn")
    .addEventListener("click", calculateStaff);

// Расчёт численности

let currentStaff = 10;
let currentSimultaneous = 7;
let currentBaseStaff = 10;
let currentReserve = 0;

function calculateStaff() {
    const workload = Number(dailyWorkload.value);
    const hours = Number(productiveHours.value);
    const reservePercent = Number(reserve.value);

    const message = document.getElementById("capacityMessage");

    if (
        !Number.isFinite(workload) ||
        !Number.isFinite(hours) ||
        !Number.isFinite(reservePercent) ||
        workload <= 0 ||
        hours <= 0 ||
        hours > 12 ||
        workload > 500 ||
        reservePercent < 0 ||
        reservePercent > 100
    ) {
        message.textContent = "Проверьте введённые параметры.";
        return;
    }

    // Одновременно работающие менеджеры

    const simultaneous = Math.ceil(workload / hours);

    // Покрытие 7 дней при графике 5/2

    const baseStaff = Math.ceil(
        simultaneous * DEPARTMENT_DAYS / SHIFTS_PER_WEEK
    );

    // Дополнительный резерв

    const totalStaff = Math.ceil(
        baseStaff * (1 + reservePercent / 100)
    );

    currentStaff = totalStaff;
    currentSimultaneous = simultaneous;
    currentBaseStaff = baseStaff;
    currentReserve = reservePercent;

    document.getElementById("simultaneousStaff")
        .textContent = simultaneous;

    document.getElementById("requiredStaff")
        .textContent = totalStaff;

    message.textContent =
        `Базовая потребность: ${baseStaff} сотрудников. ` +
        `С резервом: ${totalStaff}. ` +
        `График: 5/2, покрытие: 7 дней в неделю.`;

    document.getElementById("decisionStaff")
        .textContent = totalStaff + " человек";

    document.getElementById("decisionReserve")
        .textContent = reservePercent + "%";

    document.getElementById("decisionDays")
        .textContent = "7 дней";

    updateDecision(totalStaff, simultaneous);
}

// Управленческая рекомендация

function updateDecision(totalStaff, simultaneous) {
    const status = document.getElementById("decisionStatus");
    const title = document.getElementById("decisionTitle");
    const text = document.getElementById("decisionText");

    if (totalStaff <= OUTSOURCER_STAFF) {
        status.textContent = "РАСЧЁТНАЯ МОЩНОСТЬ ДОСТАТОЧНА";

        title.textContent =
            "Собственная команда может покрыть расчётную нагрузку";

        text.textContent =
            `Расчётная потребность — ${totalStaff} сотрудников. ` +
            `Одновременно на линии требуется ${simultaneous}. ` +
            "Это оценка численности, а не подтверждение экономической " +
            "выгодности перехода. Необходимо проверить качество обработки " +
            "и фактическую производительность.";
    } else {
        status.textContent = "ТРЕБУЕТСЯ ДОПОЛНИТЕЛЬНАЯ МОЩНОСТЬ";

        title.textContent =
            "Расчётная потребность превышает штат подрядчика";

        text.textContent =
            `Требуется ${totalStaff} сотрудников против ` +
            `${OUTSOURCER_STAFF} у подрядчика. ` +
            "Необходимо пересмотреть организацию смен и резерв.";
    }
}

// Формирование рекомендации

document.getElementById("recommendBtn")
    .addEventListener("click", () => {
        const recommendation =
            document.getElementById("recommendation");

        recommendation.hidden = false;

        recommendation.textContent =
            `При выбранном сценарии требуется ${currentStaff} сотрудников. ` +
            `Одновременно работают ${currentSimultaneous}. ` +
            `Базовый штат: ${currentBaseStaff}. ` +
            `Дополнительный резерв: ${currentReserve}%. ` +
            `У подрядчика сейчас ${OUTSOURCER_STAFF} сотрудников. ` +
            "Рекомендуется провести пилот собственной команды, " +
            "сохранив аутсорсинг до проверки качества и производительности. " +
            "Финансовое сравнение не проводится: цены в задании не указаны.";
    });

// Начальная загрузка

updateMonth();
calculateStaff();

console.log("Novaskill Dashboard успешно запущен");
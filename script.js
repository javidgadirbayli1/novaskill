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

const PEAK_WORKLOAD = 45;
const SHIFTS_PER_WEEK = 5;
const DEPARTMENT_DAYS = 7;
const OUTSOURCER_STAFF = 12;

// Элементы управления

const loadScenario = document.getElementById("loadScenario");
const dailyWorkload = document.getElementById("dailyWorkload");
const productiveHours = document.getElementById("productiveHours");
const reserve = document.getElementById("reserve");

// Ползунок операторов

const operatorsRange = document.getElementById("operatorsRange");
const operatorsValue = document.getElementById("operatorsValue");
const operatorsStatus = document.getElementById("operatorsStatus");
const workloadPerOperator = document.getElementById("workloadPerOperator");

// Элементы результатов

const simultaneousStaff = document.getElementById("simultaneousStaff");
const requiredStaff = document.getElementById("requiredStaff");
const capacityMessage = document.getElementById("capacityMessage");

const decisionStatus = document.getElementById("decisionStatus");
const decisionTitle = document.getElementById("decisionTitle");
const decisionText = document.getElementById("decisionText");

const decisionStaff = document.getElementById("decisionStaff");
const decisionReserve = document.getElementById("decisionReserve");
const decisionDays = document.getElementById("decisionDays");

const recommendation = document.getElementById("recommendation");

// Текущие результаты расчёта

let currentStaff = 10;
let currentSimultaneous = 7;
let currentBaseStaff = 10;
let currentReserve = 0;
let currentOperators = 7;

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

// Переключение показателей графика

function updateMetric() {
    const selected = metricSelect.value;

    chart.data.datasets[0].hidden = selected === "hot";
    chart.data.datasets[1].hidden = selected === "warm";

    chart.update();
}

metricSelect.addEventListener("change", updateMetric);

// Переключение сценария нагрузки

function updateScenario() {
    if (loadScenario.value === "average") {
        dailyWorkload.value =
            (PEAK_WORKLOAD * AVERAGE_CONTACTS / PEAK_CONTACTS).toFixed(1);
    }

    if (loadScenario.value === "peak") {
        dailyWorkload.value = PEAK_WORKLOAD;
    }

    calculateStaff();
}

loadScenario.addEventListener("change", updateScenario);

// Изменение параметров расчёта

[dailyWorkload, productiveHours, reserve].forEach(element => {
    element.addEventListener("input", () => {
        if (element === dailyWorkload) {
            loadScenario.value = "custom";
        }

        calculateStaff();
    });
});

// Кнопка пересчёта

document.getElementById("calculateBtn")
    .addEventListener("click", calculateStaff);

// Расчёт численности команды

function calculateStaff() {
    const workload = Number(dailyWorkload.value);
    const hours = Number(productiveHours.value);
    const reservePercent = Number(reserve.value);

    if (
        !Number.isFinite(workload) ||
        !Number.isFinite(hours) ||
        !Number.isFinite(reservePercent) ||
        workload <= 0 ||
        workload > 500 ||
        hours <= 0 ||
        hours > 12 ||
        reservePercent < 0 ||
        reservePercent > 100
    ) {
        capacityMessage.textContent =
            "Проверьте параметры: нагрузка должна быть больше 0, " +
            "полезное время — от 1 до 12 часов, резерв — от 0 до 100%.";

        return;
    }

    // Необходимое количество операторов одновременно

    const simultaneous = Math.ceil(workload / hours);

    // Общий штат с учётом графика 5/2
    // и покрытия отдела 7 дней в неделю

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

    simultaneousStaff.textContent = simultaneous;
    requiredStaff.textContent = totalStaff;

    capacityMessage.textContent =
        `Базовая потребность: ${baseStaff} сотрудников. ` +
        `С резервом: ${totalStaff}. ` +
        `График: 5/2, покрытие: 7 дней в неделю.`;

    decisionStaff.textContent = totalStaff + " человек";
    decisionReserve.textContent = reservePercent + "%";
    decisionDays.textContent = "7 дней";

    updateOperators();
    updateDecision(totalStaff, simultaneous);
}

// Работа ползунка операторов

function updateOperators() {
    const operators = Number(operatorsRange.value);
    const workload = Number(dailyWorkload.value);
    const hours = Number(productiveHours.value);

    currentOperators = operators;

    operatorsValue.textContent = operators;

    // Распределяем общую полезную работу между операторами

    const loadPerPerson = workload / operators;

    workloadPerOperator.textContent =
        `Нагрузка на одного оператора: ` +
        `${loadPerPerson.toFixed(1)} часа в день. ` +
        `Доступно по норме: ${hours} часов.`;

    // Сравниваем выбранное количество операторов
    // с расчётной потребностью

    if (operators < currentSimultaneous) {
        const deficit = currentSimultaneous - operators;

        operatorsStatus.textContent =
            `Дефицит: не хватает ${deficit} ` +
            `${getOperatorWord(deficit)} для покрытия нагрузки.`;

        operatorsStatus.className = "operators-status deficit";

    } else if (operators > currentSimultaneous) {
        const surplus = operators - currentSimultaneous;

        operatorsStatus.textContent =
            `Избыток: на ${surplus} ` +
            `${getOperatorWord(surplus)} больше расчётной потребности.`;

        operatorsStatus.className = "operators-status surplus";

    } else {
        operatorsStatus.textContent =
            "Баланс: количество операторов соответствует расчётной потребности.";

        operatorsStatus.className = "operators-status balanced";
    }
}

// Правильное склонение слова «оператор»

function getOperatorWord(number) {
    const lastTwoDigits = number % 100;
    const lastDigit = number % 10;

    if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
        return "операторов";
    }

    if (lastDigit === 1) {
        return "оператор";
    }

    if (lastDigit >= 2 && lastDigit <= 4) {
        return "оператора";
    }

    return "операторов";
}

// Изменение ползунка

operatorsRange.addEventListener("input", updateOperators);

// Управленческая рекомендация

function updateDecision(totalStaff, simultaneous) {
    if (totalStaff <= OUTSOURCER_STAFF) {
        decisionStatus.textContent =
            "РАСЧЁТНАЯ МОЩНОСТЬ ДОСТАТОЧНА";

        decisionTitle.textContent =
            "Собственная команда может покрыть расчётную нагрузку";

        decisionText.textContent =
            `Расчётная потребность — ${totalStaff} сотрудников. ` +
            `Одновременно на линии требуется ${simultaneous}. ` +
            "Это оценка численности, а не подтверждение экономической " +
            "выгодности перехода. Необходимо проверить качество обработки " +
            "и фактическую производительность.";

    } else {
        decisionStatus.textContent =
            "ТРЕБУЕТСЯ ДОПОЛНИТЕЛЬНАЯ МОЩНОСТЬ";

        decisionTitle.textContent =
            "Расчётная потребность превышает штат подрядчика";

        decisionText.textContent =
            `Требуется ${totalStaff} сотрудников против ` +
            `${OUTSOURCER_STAFF} у подрядчика. ` +
            "Необходимо пересмотреть организацию смен и резерв.";
    }
}

// Формирование итоговой рекомендации

document.getElementById("recommendBtn")
    .addEventListener("click", () => {

        recommendation.hidden = false;

        recommendation.textContent =
            `При выбранном сценарии требуется ${currentStaff} сотрудников. ` +
            `Одновременно по расчёту необходимо ${currentSimultaneous}. ` +
            `В выбранной смене: ${currentOperators} операторов. ` +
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
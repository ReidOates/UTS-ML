const form = document.getElementById("prediction-form");
const resultBox = document.getElementById("result");
const errorMessage = document.getElementById("error-message");

const predictButton = document.getElementById("predict-button");
const sampleButton = document.getElementById("sample-button");
const resetButton = document.getElementById("reset-button");

if (!form || !resultBox || !errorMessage ||
    !predictButton || !sampleButton || !resetButton) {
    console.error("Elemen HTML aplikasi tidak ditemukan.");
    throw new Error("Struktur HTML tidak cocok dengan app.js.");
}

let modelParameters = null;

const featureIds = [
    "variance",
    "skewness",
    "curtosis",
    "entropy"
];

// Memuat parameter model
async function loadModel() {
    try {
        const response = await fetch("/UTS-ML/models/model_parameters.json");

        if (!response.ok) {
            throw new Error("File parameter model tidak ditemukan.");
        }

        modelParameters = await response.json();

        if (
            !modelParameters.scaler ||
            !modelParameters.logistic_regression
        ) {
            throw new Error("Struktur parameter model tidak sesuai.");
        }

        if (
            modelParameters.features.length !== 4 ||
            modelParameters.scaler.mean.length !== 4 ||
            modelParameters.scaler.scale.length !== 4 ||
            modelParameters.logistic_regression.coefficients.length !== 4
        ) {
            throw new Error("Jumlah fitur pada model tidak sesuai.");
        }

        predictButton.disabled = false;
        predictButton.innerHTML = 'Analisis Keaslian <span aria-hidden="true">→</span>';

    } catch (error) {
        showError(
            "Model gagal dimuat. Pastikan file model_parameters.json tersedia di folder docs/models."
        );

        predictButton.disabled = true;
        predictButton.textContent = "Model Tidak Tersedia";

        console.error(error);
    }
}

// Mengambil nilai input pengguna
function getInputValues() {
    return featureIds.map((id) => {
        return Number(document.getElementById(id).value);
    });
}

// Menghitung probabilitas menggunakan Logistic Regression
function predict(values) {
    const scaler = modelParameters.scaler;
    const logistic = modelParameters.logistic_regression;

    let z = Number(logistic.intercept);

    for (let i = 0; i < values.length; i++) {
        const standardizedValue =
            (values[i] - scaler.mean[i]) / scaler.scale[i];

        z += logistic.coefficients[i] * standardizedValue;
    }

    // Sigmoid function
    const probabilityClass1 = 1 / (1 + Math.exp(-z));

    const prediction = probabilityClass1 >= 0.5 ? 1 : 0;

    return {
        prediction,
        probabilityClass0: 1 - probabilityClass1,
        probabilityClass1
    };
}

// Menampilkan hasil prediksi
function showResult(output) {
    const {
        prediction,
        probabilityClass0,
        probabilityClass1
    } = output;

    const isGenuine = prediction === 0;

    const predictedProbability = isGenuine
        ? probabilityClass0
        : probabilityClass1;

    const percentage = (predictedProbability * 100).toFixed(2);

    resultBox.hidden = false;
    resultBox.className = "result-box";

    if (isGenuine) {
        resultBox.classList.add("genuine");

        document.getElementById("result-indicator").textContent =
            "KELAS 0";

        document.getElementById("result-title").textContent =
            "Terklasifikasi sebagai Uang Asli";

        document.getElementById("result-description").textContent =
            "Berdasarkan karakteristik yang dimasukkan, model mengklasifikasikan data ke dalam kelas uang asli.";
    } else {
        resultBox.classList.add("forged");

        document.getElementById("result-indicator").textContent =
            "KELAS 1";

        document.getElementById("result-title").textContent =
            "Terklasifikasi sebagai Uang Palsu";

        document.getElementById("result-description").textContent =
            "Berdasarkan karakteristik yang dimasukkan, model mengklasifikasikan data ke dalam kelas uang palsu.";
    }

    document.getElementById("probability-value").textContent =
        percentage + "%";

    document.getElementById("probability-bar").style.width =
        percentage + "%";

    document.getElementById("probability-note").textContent =
        "Probabilitas untuk kelas hasil prediksi model. Nilai ini bukan jaminan keaslian uang.";
}

// Menampilkan pesan kesalahan
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.hidden = false;
}

// Menyembunyikan pesan kesalahan
function hideError() {
    errorMessage.hidden = true;
    errorMessage.textContent = "";
}

// Tombol analisis
form.addEventListener("submit", function (event) {
    event.preventDefault();

    hideError();

    if (!modelParameters) {
        showError("Model belum siap digunakan.");
        return;
    }

    const values = getInputValues();

    if (values.some(value => !Number.isFinite(value))) {
        showError("Pastikan semua nilai fitur telah diisi dengan angka yang valid.");
        return;
    }

    const output = predict(values);

    showResult(output);

    resultBox.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
});

// Tombol contoh data
sampleButton.addEventListener("click", function () {
    /*
      Nilai contoh diambil dari baris pertama dataset.
      Sesuaikan dengan data aktual jika contoh ini belum diperbarui.
    */
    const sampleValues = {
        variance: 3.6216,
        skewness: 8.6661,
        curtosis: -2.8073,
        entropy: -0.44699
    };

    featureIds.forEach(id => {
        document.getElementById(id).value = sampleValues[id];
    });

    hideError();
    resultBox.hidden = true;
});

// Tombol reset
resetButton.addEventListener("click", function () {
    form.reset();
    resultBox.hidden = true;
    hideError();
});

// Tombol informasi setiap fitur
document.querySelectorAll(".info-button").forEach(button => {
    button.addEventListener("click", function () {
        const targetId = this.dataset.target;
        const target = document.getElementById(targetId);

        const isHidden = target.hidden;

        target.hidden = !isHidden;
        this.setAttribute("aria-expanded", String(isHidden));
        this.textContent = isHidden ? "−" : "?";
    });
});

// Muat model ketika halaman dibuka
loadModel();

let modelParameters = null;

const form = document.getElementById("predictionForm");

const emptyResult = document.getElementById("emptyResult");
const predictionResult = document.getElementById("predictionResult");

const sampleButton = document.getElementById("sampleButton");
const resetButton = document.getElementById("resetButton");

const featureIds = [
    "variance",
    "skewness",
    "curtosis",
    "entropy"
];

async function loadModel() {
    try {
        const response = await fetch(
            "../models/model_parameters.json"
        );

        if (!response.ok) {
            throw new Error(
                "File parameter model tidak ditemukan."
            );
        }

        modelParameters = await response.json();

        console.log("Model berhasil dimuat.");

        document.getElementById(
            "predictButton"
        ).disabled = false;

    } catch (error) {
        console.error(error);

        document.getElementById(
            "predictButton"
        ).disabled = true;

        alert(
            "Model belum tersedia. Pastikan file model_parameters.json sudah disiapkan."
        );
    }
}

function sigmoid(z) {
    return 1 / (1 + Math.exp(-z));
}

function predict(features) {
    const params = modelParameters;

    const means = params.scaler.mean;
    const scales = params.scaler.scale;

    const coefficients =
        params.logistic_regression.coefficients;

    const intercept =
        params.logistic_regression.intercept;

    let z = intercept;

    for (let i = 0; i < features.length; i++) {

        const standardized =
            (features[i] - means[i]) / scales[i];

        z += standardized * coefficients[i];
    }

    const probabilityForged = sigmoid(z);

    const threshold = params.threshold;

    const predictedClass =
        probabilityForged >= threshold ? 1 : 0;

    return {
        predictedClass,
        probabilityForged,
        probabilityGenuine: 1 - probabilityForged
    };
}

function showResult(result) {

    emptyResult.hidden = true;
    predictionResult.hidden = false;

    const isForged = result.predictedClass === 1;

    const predictedProbability = isForged
        ? result.probabilityForged
        : result.probabilityGenuine;

    document.getElementById(
        "resultIcon"
    ).textContent = isForged ? "!" : "✓";

    document.getElementById(
        "resultStatus"
    ).textContent = "HASIL KLASIFIKASI";

    document.getElementById(
        "resultTitle"
    ).textContent = isForged
        ? "Uang Palsu"
        : "Uang Asli";

    document.getElementById(
        "resultDescription"
    ).textContent = isForged
        ? "Model mengklasifikasikan data sebagai uang palsu."
        : "Model mengklasifikasikan data sebagai uang asli.";

    document.getElementById(
        "probabilityText"
    ).textContent =
        (predictedProbability * 100).toFixed(2) + "%";

    document.getElementById(
        "probabilityBar"
    ).style.width =
        (predictedProbability * 100) + "%";

    document.getElementById(
        "genuineProbability"
    ).textContent =
        (result.probabilityGenuine * 100).toFixed(2) + "%";

    document.getElementById(
        "forgedProbability"
    ).textContent =
        (result.probabilityForged * 100).toFixed(2) + "%";

    document.getElementById(
        "resultIcon"
    ).style.background = isForged
        ? "#fdebec"
        : "#e9f2ee";

    document.getElementById(
        "resultIcon"
    ).style.color = isForged
        ? "#dc3545"
        : "#235347";

    document.getElementById(
        "probabilityBar"
    ).style.background = isForged
        ? "#dc3545"
        : "#235347";
}

form.addEventListener("submit", function(event) {

    event.preventDefault();

    if (!modelParameters) {
        alert("Parameter model belum tersedia.");
        return;
    }

    const values = featureIds.map(id => {
        return Number(
            document.getElementById(id).value
        );
    });

    if (!values.every(Number.isFinite)) {
        alert("Masukkan nilai fitur yang valid.");
        return;
    }

    const result = predict(values);

    console.log("Input:", values);
    console.log("Prediction:", result);

    showResult(result);
});

sampleButton.addEventListener("click", function() {

    const sample = {
        variance: 3.6216,
        skewness: 8.6661,
        curtosis: -2.8073,
        entropy: -0.44699
    };

    featureIds.forEach(id => {
        document.getElementById(id).value = sample[id];
    });

});

resetButton.addEventListener("click", function() {

    predictionResult.hidden = true;
    emptyResult.hidden = false;

});

loadModel();
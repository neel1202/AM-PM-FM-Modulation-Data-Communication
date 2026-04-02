document.addEventListener('DOMContentLoaded', function () {
    const themeBtns = document.querySelectorAll('.theme-btn');
    const htmlElement = document.documentElement;
    let charts = {};

    function setTheme(theme) {
        htmlElement.setAttribute('data-theme', theme);
        localStorage.setItem('modulation-theme', theme);
        
        themeBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.theme === theme);
        });

        if (Object.keys(charts).length > 0) {
            updateChartThemes(theme);
        }
    }

    themeBtns.forEach(btn => {
        btn.addEventListener('click', () => setTheme(btn.dataset.theme));
    });

    function createChart(id, label, color) {
        const canvas = document.getElementById(id);
        if (!canvas) return null;
        const ctx = canvas.getContext('2d');
        return new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: label,
                    data: [],
                    borderColor: color,
                    borderWidth: 2,
                    pointRadius: 0,
                    fill: false,
                    tension: 0.1,
                    spanGaps: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                elements: {
                    line: {
                    }
                },
                plugins: {
                    legend: { display: false },
                },
                scales: {
                    x: { 
                        display: false,
                        grid: { display: false }
                    },
                    y: { 
                        display: true,
                        suggestedMin: -10,
                        suggestedMax: 10,
                        grid: { color: 'rgba(0,0,0,0.05)' },
                        ticks: { 
                            color: '#888',
                            font: { size: 10 }
                        }
                    }
                }
            }
        });
    }

    function updateChartThemes(theme) {
        const gridColor = theme === 'light' ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
        const tickColor = theme === 'light' ? '#64748b' : '#94a3b8';
        
        Object.values(charts).forEach(chart => {
            if (chart) {
                chart.options.scales.y.grid.color = gridColor;
                chart.options.scales.y.ticks.color = tickColor;
                chart.update('none');
            }
        });
    }

    charts.msg = createChart("msgChart", "m(t)", "#3b82f6");
    charts.car = createChart("carChart", "c(t)", "#8b5cf6");
    charts.mod = createChart("modChart", "s(t)", "#10b981");

    const savedTheme = localStorage.getItem('modulation-theme') || 'light';
    setTheme(savedTheme);

    const inputs = {
        ac: document.getElementById("ac"),
        am: document.getElementById("am"),
        fc: document.getElementById("fc"),
        fm: document.getElementById("fm"),
        acNum: document.getElementById("ac_num"),
        amNum: document.getElementById("am_num"),
        fcNum: document.getElementById("fc_num"),
        fmNum: document.getElementById("fm_num"),
        type: document.getElementById("type")
    };

    const displays = {
        msgEq: document.getElementById("msg_f"),
        carEq: document.getElementById("car_f"),
        modEq: document.getElementById("mod_f"),
        muVal: document.getElementById("mu_val"),
        bwVal: document.getElementById("bw_val"),
        betaVal: document.getElementById("beta_val"),
        devVal: document.getElementById("dev_val"),
        bwFmVal: document.getElementById("bw_fm_val"),
        amPanel: document.getElementById("am-analysis"),
        fmPanel: document.getElementById("fm-analysis"),
        warning: document.getElementById("warning-box"),
        error: document.getElementById("error"),
        theoryTitle: document.getElementById("theory-title"),
        theoryDesc: document.getElementById("theory-desc"),
        theoryBullets: document.getElementById("theory-bullets")
    };

    const theoryData = {
        'AM': {
            title: 'Amplitude Modulation (AM)',
            desc: 'The instantaneous amplitude of the carrier $c(t)$ is varied in proportion to the message signal $m(t)$.',
            bullets: [
                'General Equation: $s(t) = A_c [1 + k_a m(t)] \\cos(2\\pi f_c t)$',
                'Sensitivity ($k_a$): Degree of amplitude change.',
                'Bandwidth: $B = 2f_m$ (Double Sideband Full Carrier).',
                'Fact: Susceptible to atmospheric noise.'
            ]
        },
        'FM': {
            title: 'Frequency Modulation (FM)',
            desc: 'The instantaneous frequency of the carrier is varied in proportion to the message signal $m(t)$.',
            bullets: [
                'General Equation: $s(t) = A_c \\cos(2\\pi f_c t + \\beta \\sin(2\\pi f_m t))$',
                'Modulation Index ($\\beta$): $\\beta = \\frac{\\Delta f}{f_m}$',
                'Bandwidth: $B \\approx 2(\\beta + 1)f_m$ (Carson\'s Rule).',
                'Benefit: Excellent Signal-to-Noise Ratio (SNR).'
            ]
        },
        'PM': {
            title: 'Phase Modulation (PM)',
            desc: 'The instantaneous phase of the carrier $c(t)$ is varied in proportion to the message signal $m(t)$.',
            bullets: [
                'General Equation: $s(t) = A_c \\cos(2\\pi f_c t + k_p m(t))$',
                'Phase Deviation ($\\Delta \\theta$): $k_p \\times A_m$',
                'Spectral Efficiency: High, used in digital PSK.',
                'Fact: Closely related to Frequency Modulation.'
            ]
        }
    };

    function syncInputs(source, target) {
        target.value = source.value;
        updateSimulator();
    }

    if (inputs.ac) {
        inputs.ac.oninput = () => syncInputs(inputs.ac, inputs.acNum);
        inputs.acNum.oninput = () => syncInputs(inputs.acNum, inputs.ac);
        inputs.am.oninput = () => syncInputs(inputs.am, inputs.amNum);
        inputs.amNum.oninput = () => syncInputs(inputs.amNum, inputs.am);
        inputs.fc.oninput = () => syncInputs(inputs.fc, inputs.fcNum);
        inputs.fcNum.oninput = () => syncInputs(inputs.fcNum, inputs.fc);
        inputs.fm.oninput = () => syncInputs(inputs.fm, inputs.fmNum);
        inputs.fmNum.oninput = () => syncInputs(inputs.fmNum, inputs.fm);
        inputs.type.onchange = updateSimulator;
    }

    function updateSimulator() {
        if (!inputs.acNum) return;

        const params = {
            Ac: parseFloat(inputs.acNum.value),
            Am: parseFloat(inputs.amNum.value),
            Fc: parseFloat(inputs.fcNum.value),
            Fm: parseFloat(inputs.fmNum.value),
            type: inputs.type.value
        };

        if (displays.error) displays.error.innerText = "";
        if (params.Fc <= params.Fm) {
            if (displays.error) displays.error.innerText = "Carrier freq (fc) must be > message freq (fm).";
            return;
        }

        const Kf = 10, Kp = 2;
        let mu = params.Am / params.Ac;
        let beta = 0, delta = 0;

        if (displays.warning) {
            displays.warning.style.display = (params.type === 'AM' && mu > 1) ? 'block' : 'none';
        }

        if (params.type === 'FM') {
            delta = Kf * params.Am;
            beta = delta / params.Fm;
        } else if (params.type === 'PM') {
            delta = Kp * params.Am;
            beta = delta; 
        }

        const labels = [], mData = [], cData = [], sData = [];
        const samples = 600;
        const duration = 0.5; 

        for (let i = 0; i < samples; i++) {
            const t = (i / samples) * duration;
            const w_c = 2 * Math.PI * params.Fc;
            const w_m = 2 * Math.PI * params.Fm;

            const m_t = params.Am * Math.cos(w_m * t);
            const c_t = params.Ac * Math.cos(w_c * t);
            let s_t = 0;

            if (params.type === 'AM') {
                s_t = params.Ac * (1 + mu * Math.cos(w_m * t)) * Math.cos(w_c * t);
            } else if (params.type === 'FM') {
                s_t = params.Ac * Math.cos(w_c * t + beta * Math.sin(w_m * t));
            } else if (params.type === 'PM') {
                s_t = params.Ac * Math.cos(w_c * t + beta * Math.cos(w_m * t));
            }

            labels.push(""); 
            mData.push(m_t);
            cData.push(c_t);
            sData.push(s_t);
        }

        if (charts.msg) {
            charts.msg.data.labels = labels;
            charts.msg.data.datasets[0].data = mData;
            charts.car.data.labels = labels;
            charts.car.data.datasets[0].data = cData;
            charts.mod.data.labels = labels;
            charts.mod.data.datasets[0].data = sData;

            const maxVal = Math.max(params.Ac, params.Am, (params.type === 'AM' ? params.Ac + params.Am : params.Ac)) + 2;
            Object.values(charts).forEach(c => {
                if (c) {
                    c.options.scales.y.suggestedMax = maxVal;
                    c.options.scales.y.suggestedMin = -maxVal;
                    c.update('none');
                }
            });
        }

        if (displays.msgEq) {
            displays.msgEq.innerHTML = `$m(t) = ${params.Am} \\cos(2\\pi ${params.Fm} t)$`;
            displays.carEq.innerHTML = `$c(t) = ${params.Ac} \\cos(2\\pi ${params.Fc} t)$`;

            if (params.type === 'AM') {
                displays.amPanel.style.display = 'grid';
                displays.fmPanel.style.display = 'none';
                displays.modEq.innerHTML = `$s(t) = ${params.Ac} [1 + ${mu.toFixed(2)} \\cos(2\\pi ${params.Fm} t)] \\cos(2\\pi ${params.Fc} t)$`;
                displays.muVal.innerText = mu.toFixed(2);
                displays.bwVal.innerText = (2 * params.Fm).toFixed(1) + " Hz";
            } else {
                displays.amPanel.style.display = 'none';
                displays.fmPanel.style.display = 'grid';
                const angleTerm = params.type === 'FM' ? '\\sin' : '\\cos';
                displays.modEq.innerHTML = `$s(t) = ${params.Ac} \\cos(2\\pi ${params.Fc} t + ${beta.toFixed(1)} ${angleTerm}(2\\pi ${params.Fm} t))$`;
                displays.betaVal.innerText = beta.toFixed(2);
                displays.devVal.innerText = delta.toFixed(1) + (params.type === 'FM' ? ' Hz' : ' rad');
                const carsonBW = 2 * (beta + 1) * params.Fm;
                displays.bwFmVal.innerText = carsonBW.toFixed(1) + " Hz";
            }

            if (displays.theoryTitle) {
                const info = theoryData[params.type];
                displays.theoryTitle.innerText = info.title;
                displays.theoryDesc.innerText = info.desc;
                displays.theoryBullets.innerHTML = info.bullets.map(b => `<li>${b}</li>`).join('');
            }

            if (window.MathJax && window.MathJax.typesetPromise) {
                MathJax.typesetPromise();
            }
        }
    }

    document.getElementById('downloadBtn').onclick = function() {
        const canvases = ['msgChart', 'carChart', 'modChart'].map(id => document.getElementById(id));
        const combined = document.createElement('canvas');
        const ctx = combined.getContext('2d');
        
        combined.width = canvases[0].width;
        combined.height = canvases[0].height * 3 + 100;

        const theme = htmlElement.getAttribute('data-theme');
        ctx.fillStyle = theme === 'light' ? '#ffffff' : (theme === 'dark' ? '#0f172a' : '#000000');
        ctx.fillRect(0, 0, combined.width, combined.height);

        ctx.fillStyle = theme === 'light' ? '#1e293b' : '#ffffff';
        ctx.font = '20px Arial';
        ctx.fillText('AM-FM-PM Modulation Simulator - Export', 20, 40);

        canvases.forEach((canvas, index) => {
            ctx.drawImage(canvas, 0, 60 + (canvas.height + 20) * index);
        });

        const link = document.createElement('a');
        link.download = `modulation_simulation_${new Date().getTime()}.png`;
        link.href = combined.toDataURL();
        link.click();
    };

    updateSimulator();
});
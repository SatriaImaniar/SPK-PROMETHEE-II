// --- BAGIAN 1: MEMBUAT TABEL DINAMIS (GENERATOR) ---

function generateTable() {
    // 1. Ambil jumlah baris (alternatif) dan kolom (kriteria) dari input user
    let numRows = parseInt(document.getElementById('input-row').value);
    let numCols = parseInt(document.getElementById('input-col').value);

    if (numRows < 2 || numCols < 2) {
        alert("Minimal harus ada 2 Alternatif dan 2 Kriteria!");
        return;
    }

    // 2. Siapkan wadah untuk Header dan Body tabel
    let thead = document.getElementById('matrixHead');
    let tbody = document.getElementById('matrixBody');
    
    thead.innerHTML = ''; // Bersihkan isi lama
    tbody.innerHTML = ''; // Bersihkan isi lama

    // 3. MEMBUAT HEADER (Kriteria)
    let headerRow = document.createElement('tr');
    
    // Kolom pertama: Label "Alternatif"
    let thFirst = document.createElement('th');
    thFirst.innerText = "";
    headerRow.appendChild(thFirst);

    // Loop untuk membuat kolom Kriteria (K1, K2, dst)
    for (let j = 0; j < numCols; j++) {
        let th = document.createElement('th');
        
        // Di dalam header ada 3 input: Nama Kriteria, Tipe (Benefit/Cost), Bobot
        th.innerHTML = `
            <div style="display:flex; flex-direction:column; gap:5px;">
                <input type="text" placeholder="Nama Kriteria" class="crit-name" value="K${j+1}" >
                <select class="crit-type">
                    <option value="benefit">Benefit (Max)</option>
                    <option value="cost">Cost (Min)</option>
                </select>
                <input type="number" class="crit-weight" value="1" min="1" placeholder="Bobot">
            </div>
        `;
        headerRow.appendChild(th);
    }
    thead.appendChild(headerRow);

    // 4. MEMBUAT BODY (Input Nilai Alternatif)
    for (let i = 0; i < numRows; i++) {
        let tr = document.createElement('tr');

        // Sel pertama: Nama Alternatif
        let tdName = document.createElement('td');
        tdName.innerHTML = `<input type="text" class="alt-name" value="Alternatif ${i+1}">`;
        tr.appendChild(tdName);

        // Sel selanjutnya: Input Nilai (Angka)
        for (let j = 0; j < numCols; j++) {
            let tdVal = document.createElement('td');
            tdVal.innerHTML = `<input type="number" class="cell-value" step="0.01" placeholder="0">`;
            tr.appendChild(tdVal);
        }
        tbody.appendChild(tr);
    }

    // 5. Ubah Tampilan (Sembunyikan Setup, Tampilkan Input)
    document.getElementById('setup-section').classList.add('hidden');
    document.getElementById('input-section').classList.remove('hidden');
    document.getElementById('result-section').classList.add('hidden');
}

function resetSetup() {
    document.getElementById('setup-section').classList.remove('hidden');
    document.getElementById('input-section').classList.add('hidden');
    document.getElementById('result-section').classList.add('hidden');
}


// --- BAGIAN 2: LOGIKA PERHITUNGAN PROMETHEE (CALCULATOR) ---

function hitungPromethee() {
    // A. MENGAMBIL DATA DARI HTML
    
    // 1. Ambil Data Kriteria (Bobot & Tipe)
    const critTypes = Array.from(document.querySelectorAll('.crit-type')).map(el => el.value); // ['benefit', 'cost', ...]
    const critWeightsRaw = Array.from(document.querySelectorAll('.crit-weight')).map(el => parseFloat(el.value) || 0);
    
    // 2. Normalisasi Bobot (Rank Sum sederhana: bobot / total bobot)
    const totalWeight = critWeightsRaw.reduce((a, b) => a + b, 0);
    if (totalWeight === 0) { alert("Total bobot tidak boleh 0!"); return; }
    const weights = critWeightsRaw.map(w => w / totalWeight);

    // 3. Ambil Data Alternatif (Nama & Nilai Matriks)
    const altNames = Array.from(document.querySelectorAll('.alt-name')).map(el => el.value);
    const inputValues = Array.from(document.querySelectorAll('.cell-value')).map(el => parseFloat(el.value) || 0);
    
    const numCols = critTypes.length;
    const numRows = altNames.length;
    
    // Ubah array flat nilai menjadi array 2D [baris][kolom]
    let matrix = [];
    for (let i = 0; i < numRows; i++) {
        matrix.push(inputValues.slice(i * numCols, (i + 1) * numCols));
    }

    // B. PROSES PERHITUNGAN MATEMATIKA

    let leavingFlow = new Array(numRows).fill(0);
    let enteringFlow = new Array(numRows).fill(0);

    // Loop Perbandingan Berpasangan (Pairwise Comparison)
    // Bandingkan Alternatif i (a) dengan Alternatif j (b)
    for (let i = 0; i < numRows; i++) {
        for (let j = 0; j < numRows; j++) {
            if (i === j) continue; // Lewati jika membandingkan diri sendiri

            let preferenceIndex = 0; // Indeks Preferensi Gabungan (pi)

            // Cek setiap kriteria (k)
            for (let k = 0; k < numCols; k++) {
                let valA = matrix[i][k];
                let valB = matrix[j][k];
                let diff = valA - valB;
                let score = 0;

                // Fungsi Preferensi Tipe I (Strict 0 atau 1)
                if (critTypes[k] === 'benefit') {
                    // Benefit: Menang jika Nilai Lebih Besar
                    if (diff > 0) score = 1;
                } else {
                    // Cost: Menang jika Nilai Lebih Kecil (Selisih negatif)
                    if (diff < 0) score = 1;
                }

                // Tambahkan ke indeks preferensi dikali bobot
                preferenceIndex += score * weights[k];
            }

            // Akumulasi Flow
            leavingFlow[i] += preferenceIndex; // i mengalahkan j
            enteringFlow[j] += preferenceIndex; // j dikalahkan oleh i
        }
    }

    // C. HASIL AKHIR (NET FLOW)
    
    let results = [];
    for (let i = 0; i < numRows; i++) {
        // Bagi dengan (n-1) untuk rata-rata
        let lf = leavingFlow[i] / (numRows - 1);
        let ef = enteringFlow[i] / (numRows - 1);
        let net = lf - ef;

        results.push({
            name: altNames[i],
            leaving: lf,
            entering: ef,
            net: net
        });
    }

    // Urutkan dari Net Flow Terbesar ke Terkecil
    results.sort((a, b) => b.net - a.net);

    // D. TAMPILKAN KE TABEL HASIL
    const resTableBody = document.querySelector('#rankTable tbody');
    resTableBody.innerHTML = '';

    results.forEach((item, index) => {
        let row = `<tr>
            <td>${index + 1}</td>
            <td>${item.name}</td>
            <td>${item.leaving.toFixed(4)}</td>
            <td>${item.entering.toFixed(4)}</td>
            <td style="font-weight:bold; color:${item.net >= 0 ? 'green' : 'red'}">
                ${item.net.toFixed(4)}
            </td>
        </tr>`;
        resTableBody.innerHTML += row;
    });

    // Munculkan bagian hasil
    document.getElementById('result-section').classList.remove('hidden');
    // Scroll ke bawah otomatis agar user lihat hasil
    document.getElementById('result-section').scrollIntoView({behavior: "smooth"});
}
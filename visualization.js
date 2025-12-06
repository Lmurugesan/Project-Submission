const width = 950;
const height = 920;
const margin = { top: 140, right: 140, bottom: 60, left: 170 };

const stressColors = {
  0: "#e2edacff",
  1: "#a9b94bff",
  2: "#6f8003ff"
};

const stressLabels = {
  0: "Low",
  1: "Medium",
  2: "High"
};

let allData = [];
let filteredData = [];

// Load data
d3.csv("stress_dataset_cleaned.csv").then(rows => {
  rows.forEach(d => {
    d.anxiety_level = +d.anxiety_level;
    d.self_esteem = +d.self_esteem;
    d.depression = +d.depression;
    d.sleep_quality = +d.sleep_quality;
    d.study_load = +d.study_load;
    d.bullying = +d.bullying;
    d.social_support = +d.social_support;

    if (d.extracurricular_activities !== undefined) {
      d.extracurricular_activities = +d.extracurricular_activities;
    }

    d.stress_level = +d.stress_level;
  });

  allData = rows;
  initControls();
  applyFilters();
});

// Controls

function initControls() {
  document.getElementById("stressFilter").addEventListener("change", applyFilters);
  document.getElementById("bullyingFilter").addEventListener("change", applyFilters);
  document.getElementById("sleepFilter").addEventListener("change", applyFilters);
  document.getElementById("studyLoadFilter").addEventListener("change", applyFilters);

  document.getElementById("resetFilters").addEventListener("click", () => {
    const stressSelect = document.getElementById("stressFilter");
    for (let i = 0; i < stressSelect.options.length; i++) {
      stressSelect.options[i].selected = true;
    }
    document.getElementById("bullyingFilter").value = "all";
    document.getElementById("sleepFilter").value = "all";
    document.getElementById("studyLoadFilter").value = "all";
    applyFilters();
  });

  document.getElementById("psychFactorSelect").addEventListener("change", redrawAll);
  document.getElementById("lifestyleFactorSelect").addEventListener("change", redrawAll);

  document.querySelectorAll(".scattervar").forEach(cb =>
    cb.addEventListener("change", redrawAll)
  );

  document.getElementById("xAxisSelect").addEventListener("change", redrawAll);
  document.getElementById("yAxisSelect").addEventListener("change", redrawAll);
  document.getElementById("showExtremesOnly").addEventListener("change", redrawAll);
}

function applyFilters() {
  const stressSelect = document.getElementById("stressFilter");
  const selectedStress = [];
  for (let i = 0; i < stressSelect.options.length; i++) {
    if (stressSelect.options[i].selected) {
      selectedStress.push(+stressSelect.options[i].value);
    }
  }

  const bullyingVal = document.getElementById("bullyingFilter").value;
  const sleepVal = document.getElementById("sleepFilter").value;
  const studyLoadVal = document.getElementById("studyLoadFilter").value;

  filteredData = allData.filter(d => {
    if (selectedStress.length && !selectedStress.includes(d.stress_level)) return false;
    if (bullyingVal !== "all" && d.bullying !== +bullyingVal) return false;
    if (sleepVal !== "all" && d.sleep_quality !== +sleepVal) return false;
    if (studyLoadVal !== "all" && d.study_load !== +studyLoadVal) return false;
    return true;
  });

  updateStats();
  redrawAll();
}

function updateStats() {
  const total = filteredData.length;
  const low = filteredData.filter(d => d.stress_level === 0).length;
  const med = filteredData.filter(d => d.stress_level === 1).length;
  const high = filteredData.filter(d => d.stress_level === 2).length;

  document.getElementById("totalStudents").textContent = total;
  document.getElementById("lowStress").textContent = low;
  document.getElementById("mediumStress").textContent = med;
  document.getElementById("highStress").textContent = high;
}

function clearViz(id) {
  d3.select("#" + id).selectAll("svg").remove();
}

function redrawAll() {
  clearViz("viz1");
  clearViz("viz2");
  clearViz("viz3");
  clearViz("viz4");

  if (!filteredData.length) return;

  drawPsychChart();
  drawLifestyleChart();
  drawScatterMatrix();
  drawExtremeScatter();
}

// Viz 1: Psychological factors vs stress

function drawPsychChart() {
  const factor = document.getElementById("psychFactorSelect").value;
  const factorLabels = {
    anxiety_level: "Anxiety Level",
    depression: "Depression",
    self_esteem: "Self Esteem"
  };

  const svg = d3
    .select("#viz1")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const g = svg
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  const groups = [0, 1, 2];

  const summary = groups.map(s => {
    const subset = filteredData.filter(d => d.stress_level === s);
    return {
      stress: s,
      avg: subset.length ? d3.mean(subset, d => d[factor]) : 0
    };
  });

  const x = d3
    .scaleBand()
    .domain(groups)
    .range([0, innerWidth])
    .padding(0.3);

  const y = d3
    .scaleLinear()
    .domain([0, d3.max(summary, d => d.avg) || 1])
    .nice()
    .range([innerHeight, 0]);

  const tooltip = d3.select("#viz1-tooltip");

  g.append("g")
    .attr("transform", `translate(0,${innerHeight})`)
    .call(d3.axisBottom(x).tickFormat(d => stressLabels[d]));

  g.append("g").call(d3.axisLeft(y));

  g.append("text")
    .attr("x", innerWidth / 2)
    .attr("y", innerHeight + 40)
    .attr("text-anchor", "middle")
    .text("Stress Level");

  g.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -innerHeight / 2)
    .attr("y", -45)
    .attr("text-anchor", "middle")
    .text("Average " + factorLabels[factor]);

  g.selectAll("rect")
    .data(summary)
    .enter()
    .append("rect")
    .attr("x", d => x(d.stress))
    .attr("y", d => y(d.avg))
    .attr("width", x.bandwidth())
    .attr("height", d => innerHeight - y(d.avg))
    .attr("fill", d => stressColors[d.stress])
    .on("mousemove", (event, d) => {
      tooltip
        .style("opacity", 1)
        .style("left", event.pageX + 10 + "px")
        .style("top", event.pageY - 20 + "px")
        .html(
          `<strong>${stressLabels[d.stress]}</strong><br>${factorLabels[factor]}: ${d.avg.toFixed(
            2
          )}`
        );
    })
    .on("mouseout", () => {
      tooltip.style("opacity", 0);
    });
}

// VIZ 2: LIFESTYLE HEATMAP 

function drawLifestyleChart() {
  const factor = document.getElementById("lifestyleFactorSelect").value;

  const factorLabelMap = {
    sleep_quality: "Sleep Quality",
    study_load: "Study Load",
    extracurricular_activities: "Extracurricular Activities",
    social_support: "Social Support"
  };

  const svg = d3
    .select("#viz2")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const g = svg
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  const tooltip = d3.select("#viz2-tooltip");

  // Lifestyle categories 1–5
  const cats = [1, 2, 3, 4, 5];
  const stressGroups = [0, 1, 2]; // 0 = low, 1 = medium, 2 = high

  // Build matrix: one cell per (category, stress_level)
  const matrix = [];
  cats.forEach(cat => {
    const subset = filteredData.filter(d => d[factor] === cat);
    const total = subset.length || 1;

    stressGroups.forEach(s => {
      const count = subset.filter(d => d.stress_level === s).length;
      const pct = (count / total) * 100;

      matrix.push({
        cat: cat,
        stress: s,
        count: count,
        pct: pct
      });
    });
  });

  const maxPct = d3.max(matrix, d => d.pct) || 1;

  const x = d3
    .scaleBand()
    .domain(cats)
    .range([0, innerWidth])
    .padding(0.05);

  const y = d3
    .scaleBand()
    .domain(stressGroups) // will show Low, Medium, High on axis
    .range([innerHeight, 0])
    .padding(0.05);

  const colorScale = d3
    .scaleLinear()
    .domain([0, maxPct])
    .range(["#FFF3E0", "#E64A19"]); 

  // Axes
  g.append("g")
    .attr("transform", `translate(0,${innerHeight})`)
    .call(d3.axisBottom(x));

  g.append("g")
    .call(
      d3
        .axisLeft(y)
        .tickFormat(d => stressLabels[d]) // Low / Medium / High
    );

  g.append("text")
    .attr("x", innerWidth / 2)
    .attr("y", innerHeight + 40)
    .attr("text-anchor", "middle")
    .text(factorLabelMap[factor] + " (1–5)");

  g.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -innerHeight / 2)
    .attr("y", -50)
    .attr("text-anchor", "middle")
    .text("Stress Level");

  // Heatmap cells
  g.selectAll(".heat-cell")
    .data(matrix)
    .enter()
    .append("rect")
    .attr("class", "heat-cell")
    .attr("x", d => x(d.cat))
    .attr("y", d => y(d.stress))
    .attr("width", x.bandwidth())
    .attr("height", y.bandwidth())
    .attr("rx", 4)
    .attr("ry", 4)
    .attr("fill", d => colorScale(d.pct))
    .attr("stroke", "#e0e0e0")
    .attr("stroke-width", 1)
    .on("mousemove", (event, d) => {
      const label = stressLabels[d.stress];
      tooltip
        .style("opacity", 1)
        .style("left", event.pageX + 10 + "px")
        .style("top", event.pageY - 25 + "px")
        .html(
          `<strong>${factorLabelMap[factor]}: ${d.cat}</strong><br>` +
          `Stress level: ${label}<br>` +
          `Students: ${d.count}<br>` +
          `Share in this category: ${d.pct.toFixed(1)}%`
        );
    })
    .on("mouseout", () => {
      tooltip.style("opacity", 0);
    });

  // Optional color legend (right side)
  const legendHeight = 240;
  const legendWidth = 22;

  const legendScale = d3
    .scaleLinear()
    .domain([0, maxPct])
    .range([legendHeight, 0]);

  const legend = svg
    .append("g")
    .attr(
      "transform",
      `translate(${width - margin.right - 40}, ${margin.top})`
    );

  // Gradient definition
  const defs = svg.append("defs");
  const gradient = defs
    .append("linearGradient")
    .attr("id", "heat-gradient")
    .attr("x1", "0%")
    .attr("y1", "100%")
    .attr("x2", "0%")
    .attr("y2", "0%");

  gradient
    .append("stop")
    .attr("offset", "0%")
    .attr("stop-color", "#FFF3E0");

  gradient
    .append("stop")
    .attr("offset", "100%")
    .attr("stop-color", "#E64A19");

  legend
    .append("rect")
    .attr("width", legendWidth)
    .attr("height", legendHeight)
    .style("fill", "url(#heat-gradient)");

  const legendAxis = d3
    .axisRight(legendScale)
    .ticks(4)
    .tickFormat(d => d.toFixed(0) + "%");

  legend
    .append("g")
    .attr("transform", `translate(${legendWidth}, 0)`)
    .call(legendAxis);

  legend
    .append("text")
    .attr("x", -10)
    .attr("y", legendHeight + 18)
    .attr("text-anchor", "start")
    .attr("font-size", 11)
    .text("% of students in cell");
}

// Viz 3: Scatterplot matrix

function drawScatterMatrix() {
  const svg = d3
    .select("#viz3")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  const vars = [];
  document.querySelectorAll(".scattervar").forEach(b => {
    if (b.checked) vars.push(b.value);
  });

  const selected = vars.slice(0, 4);
  if (selected.length < 2) {
    svg
      .append("text")
      .attr("x", width / 2)
      .attr("y", height / 2)
      .attr("text-anchor", "middle")
      .text("Select at least 2 variables");
    return;
  }

  const labels = {
    anxiety_level: "Anxiety",
    depression: "Depression",
    self_esteem: "Self-esteem",
    sleep_quality: "Sleep",
    study_load: "Study load",
    social_support: "Support"
  };

  const size = 220;
  const padding = 80;

  selected.forEach((yVar, row) => {
    selected.forEach((xVar, col) => {
      if (row <= col) return;

      const xExtent = d3.extent(filteredData, d => d[xVar]);
      const yExtent = d3.extent(filteredData, d => d[yVar]);

      const xScale = d3
        .scaleLinear()
        .domain(xExtent)
        .range([0, size]);

      const yScale = d3
        .scaleLinear()
        .domain(yExtent)
        .range([size, 0]);

      const g = svg
        .append("g")
        .attr(
          "transform",
          `translate(${margin.left + col * (size + padding)}, ${
            margin.top + (row - 1) * (size + padding)
          })`
        );

      g.selectAll("circle")
        .data(filteredData)
        .enter()
        .append("circle")
        .attr("cx", d => xScale(d[xVar]))
        .attr("cy", d => yScale(d[yVar]))
        .attr("r", 2.4)
        .attr("fill", d => stressColors[d.stress_level])
        .attr("opacity", 0.7);

      if (row === selected.length - 1) {
        g.append("text")
          .attr("x", size / 2)
          .attr("y", size + 18)
          .attr("text-anchor", "middle")
          .attr("font-size", 11)
          .text(labels[xVar]);
      }

      if (col === 0) {
        g.append("text")
          .attr("transform", "rotate(-90)")
          .attr("x", -size / 2)
          .attr("y", -25)
          .attr("text-anchor", "middle")
          .attr("font-size", 11)
          .text(labels[yVar]);
      }
    });
  });

  svg
    .append("text")
    .attr("x", width / 2)
    .attr("y", 20)
    .attr("text-anchor", "middle")
    .text("Scatterplot matrix (selected variables)");
}

// Viz 4: Extreme cases scatter

function drawExtremeScatter() {
  const xVar = document.getElementById("xAxisSelect").value;
  const yVar = document.getElementById("yAxisSelect").value;
  const extremesOnly = document.getElementById("showExtremesOnly").checked;

  const svg = d3
    .select("#viz4")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const g = svg
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  let points = filteredData.slice();
  const extremePoints = points.filter(d => d.stress_level === 2);

  if (extremesOnly) {
    points = extremePoints;
  }

  const xExtent = d3.extent(points, d => d[xVar]);
  const yExtent = d3.extent(points, d => d[yVar]);

  const xScale = d3
    .scaleLinear()
    .domain(xExtent)
    .nice()
    .range([0, innerWidth]);

  let yScale;
  if (yVar === "stress_level") {
    yScale = d3
      .scaleLinear()
      .domain([-0.1, 2.1])
      .range([innerHeight, 0]);
  } else {
    yScale = d3
      .scaleLinear()
      .domain(yExtent)
      .nice()
      .range([innerHeight, 0]);
  }

  const labelMap = {
    bullying: "Bullying",
    self_esteem: "Self esteem",
    anxiety_level: "Anxiety",
    depression: "Depression",
    social_support: "Social support",
    sleep_quality: "Sleep quality",
    stress_level: "Stress level"
  };

  g.append("g")
    .attr("transform", `translate(0,${innerHeight})`)
    .call(d3.axisBottom(xScale));

  g.append("g").call(d3.axisLeft(yScale));

  g.append("text")
    .attr("x", innerWidth / 2)
    .attr("y", innerHeight + 40)
    .attr("text-anchor", "middle")
    .text(labelMap[xVar] || xVar);

  g.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -innerHeight / 2)
    .attr("y", -45)
    .attr("text-anchor", "middle")
    .text(labelMap[yVar] || yVar);

  const tooltip = d3.select("#viz4-tooltip");

  g.selectAll("circle")
    .data(points)
    .enter()
    .append("circle")
    .attr("cx", d => xScale(d[xVar]))
    .attr("cy", d => yScale(d[yVar]))
    .attr("r", 4)
    .attr("fill", d => stressColors[d.stress_level])
    .attr("opacity", 0.7)
    .on("mousemove", (event, d) => {
      tooltip
        .style("opacity", 1)
        .style("left", event.pageX + 10 + "px")
        .style("top", event.pageY - 20 + "px")
        .html(
          `<strong>Stress: ${stressLabels[d.stress_level]}</strong><br>` +
            `${labelMap[xVar] || xVar}: ${d[xVar]}<br>` +
            `${labelMap[yVar] || yVar}: ${d[yVar]}`
        );
    })
    .on("mouseout", () => {
      tooltip.style("opacity", 0);
    });

  if (!extremesOnly) {
    g.selectAll(".extreme-outline")
      .data(extremePoints)
      .enter()
      .append("circle")
      .attr("class", "extreme-outline")
      .attr("cx", d => xScale(d[xVar]))
      .attr("cy", d => yScale(d[yVar]))
      .attr("r", 7)
      .attr("fill", "none")
      .attr("stroke", "#FF1744")
      .attr("stroke-width", 2);
  }

  
}

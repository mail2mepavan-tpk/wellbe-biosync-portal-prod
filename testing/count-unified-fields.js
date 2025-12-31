const fs = require("fs");
const html = fs.readFileSync("forms/unified-intake.html", "utf8");

const services = ["chiropractic", "massage", "cupping", "dryneedling", "colon", "iv", "nad", "vitamin", "peptide", "bloodurine"];

console.log("Field count analysis for unified-intake.html:\n");

services.forEach(service => {
  const regex = new RegExp(`id="svc-${service}"[^>]*>([\\s\\S]*?)(?=<div id="svc- < /dev/null | <div class="actions">)`, "i");
  const match = html.match(regex);
  
  if (match) {
    const section = match[1];
    const inputs = (section.match(/<input/g) || []).length;
    const textareas = (section.match(/<textarea/g) || []).length;
    const selects = (section.match(/<select/g) || []).length;
    const total = inputs + textareas + selects;
    
    console.log(`${service.toUpperCase().padEnd(15)} - ${String(total).padStart(3)} fields (${inputs} inputs, ${textareas} textareas, ${selects} selects)`);
  } else {
    console.log(`${service.toUpperCase().padEnd(15)} - Section not found`);
  }
});

(() => {
  const $ = id => document.getElementById(id);
  const tool = document.body.dataset.tool;
  let lastCopy = '';
  let currencyRequestId = 0;
  const number = value => {
    let s = String(value ?? '').trim().replace(/\s/g, '');
    if (!s) return NaN;
    if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.');
    else if (s.includes(',')) s = s.replace(',', '.');
    const n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  };
  const euro = n => new Intl.NumberFormat('nl-NL', {style:'currency',currency:'EUR'}).format(n);
  const fmt = n => new Intl.NumberFormat('nl-NL', {maximumFractionDigits:4}).format(n);
  const fail = message => {
    $('error').textContent = message;
    $('result-label').textContent = 'Voorbeeldresultaat';
    $('result-main').textContent = 'Vul je gegevens in';
    $('result-detail').textContent = '';
    lastCopy = '';
  };
  function updateDiscountMode() {
    const mode = $('discount-mode')?.value || 'normal';
    const amountLabel = $('amount-label');
    const rate2Field = $('rate2-field');
    if (amountLabel) amountLabel.textContent = mode === 'reverse' ? 'Prijs na korting (€)' : 'Oorspronkelijke prijs (€)';
    if (rate2Field) rate2Field.hidden = mode !== 'stacked';
    const sub = document.querySelector('.panel .sub');
    if (sub && tool === 'discount') {
      sub.textContent = mode === 'reverse'
        ? 'Vul de prijs na korting en het kortingspercentage in om de oude prijs terug te rekenen.'
        : mode === 'stacked'
          ? 'Vul de oorspronkelijke prijs en beide kortingspercentages in. De tweede korting gaat van de al verlaagde prijs af.'
          : 'Vul de oorspronkelijke prijs en het kortingspercentage in om de nieuwe prijs en besparing te zien.';
    }
  }
  function updatePercentageMode() {
    const mode = $('percentage-mode')?.value || 'of';
    const amountLabel = $('amount-label');
    const rateLabel = $('rate-label');
    const sub = document.querySelector('.panel .sub');
    if (amountLabel) amountLabel.textContent = mode === 'share' ? 'Deel (A)' : mode === 'change' ? 'Oude waarde' : 'Getal';
    if (rateLabel) rateLabel.textContent = mode === 'share' ? 'Totaal (B)' : mode === 'change' ? 'Nieuwe waarde' : 'Percentage (%)';
    if (sub && tool === 'percentage') {
      sub.textContent = mode === 'share'
        ? 'Vul het deel en het totaal in. Het totaal moet groter zijn dan nul.'
        : mode === 'change'
          ? 'Vul de oude en nieuwe waarde in. De oude waarde moet groter zijn dan nul.'
          : 'Vul een getal en het percentage in dat je wilt berekenen.';
    }
  }
  async function calculate() {
    $('error').textContent = '';
    $('copy-status').textContent = '';
    if (tool === 'currency') {
      const requestId = ++currencyRequestId;
      const amountField = $('amount');
      const amount = number(amountField.value);
      const from = $('currency-from').value;
      const to = $('currency-to').value;
      if (amountField.value.trim() === '' || !Number.isFinite(amount) || amount < 0 || amount > 1e15) {
        fail('Vul een geldig bedrag in tussen 0 en 1.000.000.000.000.000.');
        amountField.focus();
        return;
      }
      $('result-label').textContent = 'Valuta omrekenen';
      $('result-main').textContent = 'Wisselkoers ophalen…';
      $('result-detail').textContent = '';
      try {
        let rate = 1;
        if (from !== to) {
          const response = await fetch('https://api.frankfurter.dev/v2/rate/' + encodeURIComponent(from) + '/' + encodeURIComponent(to), {
            method: 'GET',
            headers: { Accept: 'application/json' }
          });
          if (!response.ok) throw new Error('Exchange-rate request failed');
          const data = await response.json();
          rate = Number(data.rate);
        }
        if (requestId !== currencyRequestId) return;
        const converted = amount * rate;
        if (!Number.isFinite(rate) || rate <= 0 || !Number.isFinite(converted)) throw new Error('Invalid exchange-rate data');
        const formatted = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: to, maximumFractionDigits: 4 }).format(converted);
        $('result-label').textContent = fmt(amount) + ' ' + from + ' omgerekend naar ' + to;
        $('result-main').textContent = formatted;
        $('result-detail').textContent = from === to ? 'De gekozen valuta is hetzelfde. Er is geen wisselkoers nodig.' : 'Wisselkoers: 1 ' + from + ' = ' + fmt(rate) + ' ' + to + '. Koers opgehaald via Frankfurter.';
        lastCopy = fmt(amount) + ' ' + from + ' = ' + formatted + (from === to ? '' : '\\nWisselkoers: 1 ' + from + ' = ' + fmt(rate) + ' ' + to);
      } catch (error) {
        if (requestId !== currencyRequestId) return;
        fail('De actuele wisselkoers kon niet worden opgehaald. Controleer je internetverbinding en probeer het opnieuw.');
      }
      return;
    }
    if (tool === 'net') {
      const salary = number($('salary').value);
      if ($('salary').value.trim() === '' || !Number.isFinite(salary) || salary < 0 || salary > 1000000) {
        fail('Vul een geldig bruto maandloon in tussen € 0 en € 1.000.000.');
        $('salary').focus();
        return;
      }
      const holidayIncluded = $('holiday').checked;
      const useCredits = $('credits').checked;
      const annualGross = salary * 12 * (holidayIncluded ? 1.08 : 1);
      const tax = Math.min(annualGross, 38883) * 0.3575
        + Math.max(0, Math.min(annualGross - 38883, 39543)) * 0.3756
        + Math.max(0, annualGross - 78426) * 0.495;
      const generalCredit = annualGross <= 29736 ? 3115
        : annualGross < 78426 ? Math.max(0, 3115 - 0.06398 * (annualGross - 29736)) : 0;
      let laborCredit = 0;
      if (annualGross <= 11965) laborCredit = annualGross * 0.08324;
      else if (annualGross <= 25845) laborCredit = 996 + 0.31009 * (annualGross - 11965);
      else if (annualGross <= 45592) laborCredit = 5300 + 0.0195 * (annualGross - 25845);
      else if (annualGross < 132920) laborCredit = Math.max(0, 5685 - 0.06510 * (annualGross - 45592));
      const credits = useCredits ? generalCredit + laborCredit : 0;
      const taxAfterCredits = Math.max(0, tax - credits);
      const netAnnual = Math.max(0, annualGross - taxAfterCredits);
      const netMonthlyAverage = netAnnual / 12;
      $('result-label').textContent = 'Geschat gemiddeld nettoloon per maand';
      $('result-main').textContent = euro(netMonthlyAverage);
      $('result-detail').textContent = 'Bruto jaarloon: ' + euro(annualGross) + ' · geschatte loonheffing na ' + (useCredits ? 'heffingskortingen' : 'zonder heffingskortingen') + ': ' + euro(taxAfterCredits) + ' per jaar. ' + (holidayIncluded ? 'Inclusief 8% vakantiegeld verdeeld over het jaar.' : 'Exclusief vakantiegeld.');
      lastCopy = 'Geschat netto gemiddeld per maand: ' + euro(netMonthlyAverage) + '\nGeschat bruto per jaar: ' + euro(annualGross) + '\nGeschatte loonheffing per jaar: ' + euro(taxAfterCredits);
      $('error').textContent = '';
      return;
    }
    if (tool === 'weighted') {
      const rows = [...document.querySelectorAll('.grade-row')];
      if (!rows.length) { fail('Voeg minimaal één cijfer toe.'); return; }
      let total = 0, weights = 0;
      for (const row of rows) {
        const gradeField = row.querySelector('.grade-input');
        const weightField = row.querySelector('.weight-input');
        const grade = number(gradeField.value), weight = number(weightField.value);
        if (!Number.isFinite(grade) || grade < 1 || grade > 10) { fail('Elk cijfer moet tussen 1 en 10 liggen.'); gradeField.focus(); return; }
        if (!Number.isFinite(weight) || weight <= 0 || weight > 100) { fail('Elke weging moet groter zijn dan 0 en maximaal 100 zijn.'); weightField.focus(); return; }
        total += grade * weight; weights += weight;
      }
      const average = total / weights;
      $('result-label').textContent = 'Gewogen gemiddelde';
      $('result-main').textContent = fmt(average);
      $('result-detail').textContent = 'Som van cijfer × weging: ' + fmt(total) + '. Totale weging: ' + fmt(weights) + '.';
      lastCopy = fmt(average);
      return;
    }
    if (tool === 'needed') {
      const fields = [
        [$('current-grade'), 1, 10, 'Je huidige gemiddelde moet tussen 1 en 10 liggen.'],
        [$('current-weight'), 0.1, 100, 'De huidige weging moet groter zijn dan 0 en maximaal 100 zijn.'],
        [$('target-grade'), 1, 10, 'Je doelgemiddelde moet tussen 1 en 10 liggen.'],
        [$('next-weight'), 0.1, 100, 'De weging van de volgende toets moet groter zijn dan 0 en maximaal 100 zijn.']
      ];
      const values = [];
      for (const [field, min, max, message] of fields) {
        const value = number(field.value);
        if (field.value.trim() === '' || !Number.isFinite(value) || value < min || value > max) { fail(message); field.focus(); return; }
        values.push(value);
      }
      const [current, currentWeight, target, nextWeight] = values;
      const required = (target * (currentWeight + nextWeight) - current * currentWeight) / nextWeight;
      $('result-label').textContent = 'Benodigd cijfer';
      if (required > 10) {
        $('result-main').textContent = '> 10';
        $('result-detail').textContent = 'Dit doel is met alleen de volgende toets niet haalbaar.';
        lastCopy = '> 10, doel niet haalbaar met één toets';
      } else if (required <= 1) {
        $('result-main').textContent = '1,00 of hoger';
        $('result-detail').textContent = 'Een 1 of hoger is voldoende om je doelgemiddelde te bereiken.';
        lastCopy = '1,00 of hoger';
      } else {
        const minimum = Math.ceil((required - 1e-12) * 100) / 100;
        $('result-main').textContent = fmt(minimum);
        $('result-detail').textContent = 'Minimaal benodigd cijfer op twee decimalen; je school kan andere afrondingsregels hanteren.';
        lastCopy = fmt(minimum);
      }
      return;
    }
    if (tool === 'hourly') {
      const wage = number($('amount').value), hours = number($('hours').value);
      if (!Number.isFinite(wage) || wage < 0 || $('amount').value.trim() === '') { fail('Vul een geldig bruto uurloon van 0 of hoger in.'); $('amount').focus(); return; }
      if (!Number.isFinite(hours) || hours <= 0 || hours > 168 || $('hours').value.trim() === '') { fail('Vul uren per week in tussen 0 en 168.'); $('hours').focus(); return; }
      const week = wage * hours, month = wage * hours * 52 / 12, year = wage * hours * 52;
      if (![week, month, year].every(Number.isFinite)) {
        fail('Dit uurloon is te hoog om veilig te berekenen.');
        $('amount').focus();
        return;
      }
      $('result-label').textContent = 'Bruto salaris bij ' + fmt(hours) + ' uur per week';
      $('result-main').textContent = euro(month) + ' per maand';
      $('result-detail').textContent = 'Per week: ' + euro(week) + ' · Per jaar: ' + euro(year) + '. Exclusief vakantiegeld, toeslagen en inhoudingen.';
      lastCopy = 'Bruto per week: ' + euro(week) + '\nBruto per maand: ' + euro(month) + '\nBruto per jaar: ' + euro(year);
      return;
    }
    if (tool === 'time') {
      const start = $('start').value, end = $('end').value, pause = number($('pause').value);
      const toMinutes = value => {
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return NaN;
        const [hours, minutes] = value.split(':').map(Number);
        return hours * 60 + minutes;
      };
      let startMinutes = toMinutes(start), endMinutes = toMinutes(end);
      if (!Number.isFinite(startMinutes)) { fail('Vul een geldige begintijd in.'); $('start').focus(); return; }
      if (!Number.isFinite(endMinutes)) { fail('Vul een geldige eindtijd in.'); $('end').focus(); return; }
      if (!Number.isFinite(pause) || !Number.isInteger(pause) || pause < 0 || pause > 1440 || $('pause').value.trim() === '') { fail('Pauze moet een heel aantal minuten tussen 0 en 1.440 zijn.'); $('pause').focus(); return; }
      if (endMinutes < startMinutes) endMinutes += 1440;
      const minutes = endMinutes - startMinutes - pause;
      if (minutes < 0) { fail('De pauze kan niet langer zijn dan de berekende tijdsduur.'); $('pause').focus(); return; }
      const hours = Math.floor(minutes / 60), remainder = minutes % 60;
      $('result-label').textContent = 'Netto tijdsduur';
      $('result-main').textContent = hours + ' uur ' + remainder + ' min';
      $('result-detail').textContent = 'Totaal: ' + fmt(minutes / 60) + ' uur, inclusief eventuele overgang naar de volgende dag en exclusief pauze.';
      lastCopy = hours + ' uur ' + remainder + ' min';
      return;
    }
    if (tool === 'bmi') {
      const height = number($('height').value), weight = number($('weight').value);
      if (!Number.isFinite(height) || height < 50 || height > 250 || $('height').value.trim() === '') { fail('Vul een lengte in tussen 50 en 250 cm.'); $('height').focus(); return; }
      if (!Number.isFinite(weight) || weight < 2 || weight > 500 || $('weight').value.trim() === '') { fail('Vul een gewicht in tussen 2 en 500 kg.'); $('weight').focus(); return; }
      const bmi = weight / ((height / 100) ** 2);
      $('result-label').textContent = 'BMI (rekenkundige uitkomst)';
      $('result-main').textContent = fmt(bmi);
      $('result-detail').textContent = 'BMI is een globale maat en geen diagnose. Voor personen jonger dan 18 jaar is beoordeling op leeftijd en groei nodig.';
      lastCopy = fmt(bmi);
      return;
    }
    const amountField = $('amount');
    const amount = number(amountField.value);
    if (amountField.value.trim() === '' || !Number.isFinite(amount) || amount < 0) {
      fail('Vul een geldig bedrag of getal van 0 of hoger in.');
      amountField.focus();
      return;
    }
    if (tool === 'discount') {
      const mode = $('discount-mode')?.value || 'normal';
      const rateField = $('rate');
      const rate = number(rateField.value);
      if (rateField.value.trim() === '' || !Number.isFinite(rate) || rate < 0 || rate > 100) {
        fail('Vul een kortingspercentage tussen 0 en 100 in.');
        rateField.focus();
        return;
      }
      if (mode === 'reverse') {
        if (rate >= 100) {
          fail('Bij 100% korting kun je de oorspronkelijke prijs niet terugrekenen, omdat de nieuwe prijs 0 is.');
          rateField.focus();
          return;
        }
        const original = amount / (1 - rate / 100);
        if (!Number.isFinite(original)) { fail('Deze waarden zijn te groot om veilig te berekenen.'); return; }
        const saving = original - amount;
        $('result-label').textContent = 'Oorspronkelijke prijs vóór korting';
        $('result-main').textContent = euro(original);
        $('result-detail').textContent = 'Prijs na korting: ' + euro(amount) + ' · Besparing: ' + euro(saving) + ' · Korting: ' + fmt(rate) + '%.';
        lastCopy = 'Oorspronkelijke prijs: ' + euro(original) + '\nPrijs na korting: ' + euro(amount) + '\nBesparing: ' + euro(saving);
        return;
      }
      if (mode === 'stacked') {
        const secondField = $('rate2');
        const second = number(secondField.value);
        if (secondField.value.trim() === '' || !Number.isFinite(second) || second < 0 || second > 100) {
          fail('Vul een tweede kortingspercentage tussen 0 en 100 in.');
          secondField.focus();
          return;
        }
        const afterFirst = amount * (1 - rate / 100);
        const finalPrice = afterFirst * (1 - second / 100);
        const saving = amount - finalPrice;
        const effective = amount === 0 ? 0 : saving / amount * 100;
        if (![afterFirst, finalPrice, saving, effective].every(Number.isFinite)) { fail('Deze waarden zijn te groot om veilig te berekenen.'); return; }
        $('result-label').textContent = 'Prijs na stapelkorting';
        $('result-main').textContent = euro(finalPrice);
        $('result-detail').textContent = 'Na ' + fmt(rate) + '%: ' + euro(afterFirst) + ' · Daarna ' + fmt(second) + '% · Totale besparing: ' + euro(saving) + ' (' + fmt(effective) + '% effectief).';
        lastCopy = 'Prijs na stapelkorting: ' + euro(finalPrice) + '\nBesparing: ' + euro(saving) + '\nEffectieve korting: ' + fmt(effective) + '%';
        return;
      }
      const saving = amount * rate / 100;
      const finalPrice = amount - saving;
      if (![saving, finalPrice].every(Number.isFinite)) { fail('Deze waarden zijn te groot om veilig te berekenen.'); return; }
      $('result-label').textContent = 'Prijs na ' + fmt(rate) + '% korting';
      $('result-main').textContent = euro(finalPrice);
      $('result-detail').textContent = 'Je bespaart ' + euro(saving) + '. Oorspronkelijke prijs: ' + euro(amount) + '.';
      lastCopy = 'Prijs na korting: ' + euro(finalPrice) + '\nBesparing: ' + euro(saving);
      return;
    }
    if (tool === 'percentage') {
      const mode = $('percentage-mode')?.value || 'of';
      const rateField = $('rate');
      const second = number(rateField.value);
      if (rateField.value.trim() === '' || !Number.isFinite(second) || second < 0 || second > 1e12) {
        fail('Vul een geldige tweede waarde van 0 of hoger in.');
        rateField.focus();
        return;
      }
      let result, label, detail;
      if (mode === 'share') {
        if (second === 0) {
          fail('Het totaal moet groter zijn dan 0 om een percentage te berekenen.');
          rateField.focus();
          return;
        }
        result = amount / second * 100;
        label = fmt(amount) + ' van ' + fmt(second) + ' is';
        detail = 'Berekening: ' + fmt(amount) + ' ÷ ' + fmt(second) + ' × 100.';
      } else if (mode === 'change') {
        if (amount === 0) {
          fail('De oude waarde moet groter zijn dan 0 om procentuele verandering te berekenen.');
          $('amount').focus();
          return;
        }
        result = (second - amount) / amount * 100;
        label = 'Procentuele verandering';
        detail = 'Van ' + fmt(amount) + ' naar ' + fmt(second) + ': ' + (result > 0 ? 'stijging' : result < 0 ? 'daling' : 'geen verandering') + '.';
      } else {
        if (second > 1000000) {
          fail('Vul een percentage tussen 0 en 1.000.000 in.');
          rateField.focus();
          return;
        }
        result = amount * second / 100;
        label = fmt(second) + '% van ' + fmt(amount) + ' is';
        detail = 'Berekening: ' + fmt(amount) + ' × ' + fmt(second) + ' ÷ 100.';
      }
      if (!Number.isFinite(result)) { fail('Deze waarden zijn te groot om veilig te berekenen.'); return; }
      $('result-label').textContent = label;
      $('result-main').textContent = fmt(result) + (mode === 'of' ? '' : '%');
      $('result-detail').textContent = detail;
      lastCopy = $('result-main').textContent;
      return;
    }
    if (tool === 'vat') {
      const rate = number($('rate').value);
      const mode = $('mode').value;
      if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
        fail('Kies een geldig BTW-percentage tussen 0 en 100%.');
        $('rate').focus();
        return;
      }
      let base, vat, total;
      if (mode === 'exclusive') { base = amount; vat = base * rate / 100; total = base + vat; }
      else { total = amount; base = total / (1 + rate / 100); vat = total - base; }
      if (![base, vat, total].every(Number.isFinite)) {
        fail('Dit bedrag is te hoog om veilig te berekenen.');
        amountField.focus();
        return;
      }
      $('result-label').textContent = mode === 'exclusive' ? 'Bedrag inclusief BTW' : 'Bedrag exclusief BTW';
      $('result-main').textContent = euro(mode === 'exclusive' ? total : base);
      $('result-detail').textContent = 'BTW (' + fmt(rate) + '%): ' + euro(vat) + ' · Exclusief: ' + euro(base) + ' · Inclusief: ' + euro(total) + '.';
      lastCopy = 'Exclusief BTW: ' + euro(base) + '\nBTW (' + fmt(rate) + '%): ' + euro(vat) + '\nInclusief BTW: ' + euro(total);
    }
  }
  function reset() {
    $('tool-form').reset();
    if (tool === 'discount') updateDiscountMode();
    if (tool === 'percentage') updatePercentageMode();
    $('error').textContent = '';
    $('result-label').textContent = 'Voorbeeldresultaat';
    $('result-main').textContent = 'Vul je gegevens in';
    $('result-detail').textContent = '';
    $('copy-status').textContent = '';
    lastCopy = '';
  }
  $('calculate').addEventListener('click', calculate);
  $('percentage-mode')?.addEventListener('change', updatePercentageMode);
  if (tool === 'percentage') updatePercentageMode();
  $('discount-mode')?.addEventListener('change', updateDiscountMode);
  if (tool === 'discount') updateDiscountMode();
  $('reset').addEventListener('click', reset);
  $('tool-form').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); calculate(); } });
  $('copy').addEventListener('click', async () => {
    if (!lastCopy) { $('copy-status').textContent = 'Bereken eerst een resultaat.'; return; }
    try {
      await navigator.clipboard.writeText(lastCopy);
      $('copy-status').textContent = 'Resultaat gekopieerd.';
    } catch (error) {
      const area = document.createElement('textarea');
      area.value = lastCopy; area.setAttribute('readonly',''); area.style.position = 'fixed'; area.style.opacity = '0';
      document.body.appendChild(area); area.select();
      const ok = document.execCommand('copy'); area.remove();
      $('copy-status').textContent = ok ? 'Resultaat gekopieerd.' : 'Kopiëren lukte niet. Selecteer het resultaat handmatig.';
    }
  });
  const clearStaleResult = () => {
    $('error').textContent = '';
    $('copy-status').textContent = '';
    $('result-label').textContent = 'Voorbeeldresultaat';
    $('result-main').textContent = 'Vul je gegevens in';
    $('result-detail').textContent = '';
    lastCopy = '';
  };
  $('tool-form').addEventListener('input', clearStaleResult);
  $('tool-form').addEventListener('change', clearStaleResult);
})();
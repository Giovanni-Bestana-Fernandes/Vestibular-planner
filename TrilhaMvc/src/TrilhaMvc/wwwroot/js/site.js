function trilhaToast(message, variant) {
  variant = variant || "primary";
  var container = document.getElementById("trilha-toasts");
  if (!container) return;
  var el = document.createElement("div");
  el.className = "toast align-items-center text-white border-0 bg-" + variant;
  el.setAttribute("role", "alert");
  el.innerHTML =
    '<div class="d-flex">' +
    '<div class="toast-body">' + message + "</div>" +
    '<button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>' +
    "</div>";
  container.appendChild(el);
  var toast = new bootstrap.Toast(el, { delay: 4000 });
  toast.show();
  el.addEventListener("hidden.bs.toast", function () { el.remove(); });
}

document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll("[data-trilha-flash]").forEach(function (node) {
    var variant = node.getAttribute("data-trilha-flash") === "error" ? "danger" : "success";
    trilhaToast(node.textContent, variant);
  });

  // Sidebar toggle (mobile)
  var toggle = document.getElementById("trilha-sidebar-toggle");
  var sidebar = document.getElementById("trilha-sidebar");
  if (toggle && sidebar) {
    toggle.addEventListener("click", function () {
      sidebar.classList.toggle("show");
    });
  }

  // Wizard genérico (onboarding/diagnóstico): passos com data-step
  document.querySelectorAll("[data-wizard]").forEach(function (wizard) {
    var steps = Array.prototype.slice.call(wizard.querySelectorAll("[data-step]"));
    var current = 0;

    function render() {
      steps.forEach(function (s, i) { s.classList.toggle("d-none", i !== current); });
      wizard.querySelectorAll("[data-wizard-progress]").forEach(function (p) {
        p.textContent = "Passo " + (current + 1) + " de " + steps.length;
      });
      wizard.querySelectorAll("[data-wizard-back]").forEach(function (b) { b.disabled = current === 0; });
      wizard.querySelectorAll("[data-wizard-next]").forEach(function (b) { b.classList.toggle("d-none", current === steps.length - 1); });
      wizard.querySelectorAll("[data-wizard-submit]").forEach(function (b) { b.classList.toggle("d-none", current !== steps.length - 1); });
    }

    wizard.querySelectorAll("[data-wizard-next]").forEach(function (btn) {
      btn.addEventListener("click", function () { if (current < steps.length - 1) { current++; render(); } });
    });
    wizard.querySelectorAll("[data-wizard-back]").forEach(function (btn) {
      btn.addEventListener("click", function () { if (current > 0) { current--; render(); } });
    });

    render();
  });

  // Resposta de exercício via AJAX (fetch), preserva UX de feedback imediato
  document.querySelectorAll("[data-exercicio]").forEach(function (bloco) {
    var exercicioId = bloco.getAttribute("data-exercicio");
    var respondido = bloco.getAttribute("data-respondido") === "true";
    var botoes = Array.prototype.slice.call(bloco.querySelectorAll("[data-opcao]"));

    if (respondido) botoes.forEach(function (b) { b.disabled = true; });

    botoes.forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (btn.disabled) return;
        var letra = btn.getAttribute("data-opcao");
        var token = document.querySelector('input[name="__RequestVerificationToken"]').value;

        fetch("/Curso/ResponderExercicio", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: "exercicioId=" + encodeURIComponent(exercicioId) + "&escolhida=" + encodeURIComponent(letra) + "&__RequestVerificationToken=" + encodeURIComponent(token),
        })
          .then(function (r) { return r.json(); })
          .then(function (data) {
            botoes.forEach(function (b) {
              b.disabled = true;
              var l = b.getAttribute("data-opcao");
              if (l === letra) b.classList.add(data.correta ? "correta" : "errada");
              else if (!data.correta && b.getAttribute("data-correta") === "true") b.classList.add("correta");
            });
            var feedback = bloco.querySelector("[data-feedback]");
            if (feedback) {
              feedback.classList.remove("d-none");
              feedback.classList.add(data.correta ? "correta" : "errada");
              feedback.innerHTML = "<strong>" + (data.correta ? "Correto! " : "Errado. ") + "</strong>" + (data.explicacao || "");
            }
          })
          .catch(function () { trilhaToast("Falha ao registrar resposta.", "danger"); });
      });
    });
  });
});

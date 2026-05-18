(function () {
  function config() {
    return window.LA_VOGA_SITE || {};
  }

  function isSupabaseReady() {
    const c = config();
    return Boolean(c.supabaseUrl && c.supabaseAnonKey && c.branchId);
  }

  async function insertRow(table, row) {
    const c = config();
    const response = await fetch(c.supabaseUrl.replace(/\/$/, "") + "/rest/v1/" + table, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: c.supabaseAnonKey,
        Authorization: "Bearer " + c.supabaseAnonKey,
        Prefer: "return=minimal"
      },
      body: JSON.stringify(row)
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(detail || "Could not save your request. Please call us.");
    }
  }

  function openMailto(subject, body) {
    const c = config();
    window.location.href =
      "mailto:" +
      encodeURIComponent(c.email || "info@lavoga.co.za") +
      "?subject=" +
      encodeURIComponent(subject) +
      "&body=" +
      encodeURIComponent(body);
  }

  function setFeedback(element, message, type) {
    const base = element.classList.contains("form-feedback") ? "form-feedback" : "feedback";
    element.className = base + " " + type;
    element.textContent = message;
  }

  window.LaVogaForms = {
    isSupabaseReady: isSupabaseReady,

    bindContactForm: function (formId, feedbackId) {
      const form = document.getElementById(formId);
      const feedback = document.getElementById(feedbackId);
      if (!form || !feedback) return;

      form.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (window.LaVogaDemo && window.LaVogaDemo.isEnabled()) {
          window.LaVogaDemo.show("contact");
          return;
        }
        feedback.className = feedback.classList.contains("form-feedback") ? "form-feedback" : "feedback";

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const subject = document.getElementById("subject").value.trim();
        const message = document.getElementById("message").value.trim();

        if (!name || !email || !subject || message.length < 12) {
          setFeedback(feedback, "Please complete all fields (message at least 12 characters).", "error");
          return;
        }

        try {
          if (isSupabaseReady()) {
            await insertRow("website_contact_messages", {
              branch_id: config().branchId,
              full_name: name,
              email: email,
              subject: subject,
              message: message
            });
            setFeedback(
              feedback,
              "Message received — our team will respond to " + email + ".",
              "success"
            );
            form.reset();
            return;
          }

          openMailto(
            "La Voga inquiry: " + subject,
            "Name: " + name + "\nEmail: " + email + "\n\n" + message
          );
          setFeedback(
            feedback,
            "Opening your email app — send the message to reach us.",
            "success"
          );
        } catch (err) {
          setFeedback(
            feedback,
            err.message || "Something went wrong. Please call 010 825 4627.",
            "error"
          );
        }
      });
    },

    bindReservationForm: function (formId, feedbackId, fieldMap) {
      const form = document.getElementById(formId);
      const feedback = document.getElementById(feedbackId);
      if (!form || !feedback) return;

      const fields = Object.assign(
        {
          name: "name",
          email: "email",
          phone: "phone",
          time: "time",
          guests: "guests",
          note: "note"
        },
        fieldMap || {}
      );

      form.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (window.LaVogaDemo && window.LaVogaDemo.isEnabled()) {
          window.LaVogaDemo.show("reservation");
          return;
        }
        feedback.className = feedback.classList.contains("form-feedback") ? "form-feedback" : "feedback";

        const name = document.getElementById(fields.name).value.trim();
        const email = document.getElementById(fields.email).value.trim();
        const phone = document.getElementById(fields.phone).value.trim();
        const timeValue = document.getElementById(fields.time).value;
        const guestsRaw = document.getElementById(fields.guests).value;
        const guests = Number(guestsRaw);
        const noteEl = document.getElementById(fields.note);
        const notes = noteEl ? noteEl.value.trim() : "";

        if (!name || !email || !phone || !timeValue || !guests || guests < 1) {
          setFeedback(feedback, "Please complete all required fields.", "error");
          return;
        }

        const requestedStart = new Date(timeValue);
        if (Number.isNaN(requestedStart.getTime()) || requestedStart <= new Date()) {
          setFeedback(feedback, "Please choose a future date and time.", "error");
          return;
        }

        try {
          if (isSupabaseReady()) {
            await insertRow("website_reservation_requests", {
              branch_id: config().branchId,
              full_name: name,
              email: email,
              phone: phone,
              requested_start: requestedStart.toISOString(),
              guest_count: guests,
              notes: notes
            });
            setFeedback(
              feedback,
              "Request received — we will confirm by phone or email shortly.",
              "success"
            );
            form.reset();
            return;
          }

          openMailto(
            "La Voga reservation request",
            [
              "Name: " + name,
              "Email: " + email,
              "Phone: " + phone,
              "Guests: " + guests,
              "When: " + requestedStart.toLocaleString(),
              notes ? "Notes: " + notes : ""
            ].join("\n")
          );
          setFeedback(
            feedback,
            "Opening your email app — send the message to request a table.",
            "success"
          );
        } catch (err) {
          setFeedback(
            feedback,
            err.message || "Something went wrong. Please call 010 825 4627.",
            "error"
          );
        }
      });
    }
  };
})();

// ============================================================
// ADMISSION EMAIL TEMPLATES
// ============================================================

// ============================================================
// APPLICATION RECEIVED / SUCCESS EMAIL
// ============================================================

export const getAdmissionSubmissionTemplate = ({
  name,
}) => `
<!DOCTYPE html>
<html>
<body style="
  margin:0;
  padding:30px;
  background:#f8fafc;
  font-family:Arial,sans-serif;
  color:#0f172a;
">

<div style="
  max-width:600px;
  margin:auto;
  background:#ffffff;
  border-radius:20px;
  padding:35px;
  box-shadow:0 10px 35px rgba(0,0,0,0.08);
">

  <h2 style="
    margin-top:0;
    color:#7c3aed;
  ">
    Admission Application Received
  </h2>

  <p>
    Hello <strong>${name}</strong>,
  </p>

  <p style="line-height:1.7;">
    Your admission application and submitted
    documents have been successfully received.
  </p>

  <p style="line-height:1.7;">
    Our AI-assisted evaluation system is processing
    your submitted information and preparing your
    admission profile for review.
  </p>

  <div style="
    margin-top:25px;
    padding:18px;
    border-radius:14px;
    background:#f3e8ff;
    color:#6b21a8;
  ">
    Your application is currently under review.
  </div>

  <p style="
    margin-top:30px;
    color:#64748b;
    font-size:13px;
  ">
    Thank you for submitting your application.
  </p>

</div>

</body>
</html>
`;

// ============================================================
// AI PROCESSING FAILED EMAIL
// ============================================================

export const getAdmissionProcessingFailedTemplate = ({
  name,
}) => `
<!DOCTYPE html>
<html>
<body style="
  margin:0;
  padding:30px;
  background:#f8fafc;
  font-family:Arial,sans-serif;
  color:#0f172a;
">

<div style="
  max-width:600px;
  margin:auto;
  background:#ffffff;
  border-radius:20px;
  padding:35px;
  box-shadow:0 10px 35px rgba(255, 219, 219, 0.08);
">

  <h2 style="
    margin-top:0;
    color:#dc2626;
  ">
    Admission Application Processing Update
  </h2>

  <p>
    Hello <strong>${name}</strong>,
  </p>

  <p style="
    line-height:1.7;
  ">
    Unfortunately, we were unable to process your
    submitted information from our side.
  </p>

  <p style="
    line-height:1.7;
  ">
    This can happen in rare cases when we are unable
    to complete the automated document evaluation
    process.
  </p>

  <div style="
    margin-top:25px;
    padding:18px;
    border-radius:14px;
    background:#fef2f2;
    border:1px solid #fecaca;
    color:#991b1b;
  ">
    Please fill out the admission form again and
    resubmit your required documents.
  </div>

  <p style="
    margin-top:30px;
    color:#64748b;
    font-size:13px;
    line-height:1.6;
  ">
    We apologize for the inconvenience and appreciate
    your patience.
  </p>

</div>

</body>
</html>
`;

// ============================================================
// ADMISSION DECISION EMAIL
// ============================================================

export const getAdmissionDecisionTemplate = ({
  name,
  status,
  score,
}) => {
  const accepted =
    status === "accepted";

  return `
<!DOCTYPE html>
<html>
<body style="
  margin:0;
  padding:30px;
  background:#f8fafc;
  font-family:Arial,sans-serif;
  color:#0f172a;
">

<div style="
  max-width:600px;
  margin:auto;
  background:#ffffff;
  border-radius:20px;
  padding:35px;
  box-shadow:0 10px 35px rgba(0,0,0,0.08);
">

  <h2 style="
    margin-top:0;
    color:${accepted ? "#059669" : "#dc2626"};
  ">
    ${
      accepted
        ? "Admission Application Accepted"
        : "Admission Application Update"
    }
  </h2>

  <p>
    Hello <strong>${name}</strong>,
  </p>

  ${
    accepted
      ? `
        <p style="line-height:1.7;">
          We are pleased to inform you that your
          admission application has been accepted
          following the evaluation process.
        </p>
      `
      : `
        <p style="line-height:1.7;">
          After reviewing your submitted application,
          we are unable to move forward with your
          admission application at this time.
        </p>
      `
  }

  ${
    typeof score === "number"
      ? `
        <div style="
          margin-top:20px;
          padding:18px;
          border-radius:14px;
          background:#f8fafc;
          border:1px solid #e2e8f0;
        ">
          <strong>AI Evaluation Score:</strong>
          ${score}/100
        </div>
      `
      : ""
  }

  <p style="
    margin-top:30px;
    color:#64748b;
    font-size:13px;
  ">
    Thank you for your interest.
  </p>

</div>

</body>
</html>
`;
};
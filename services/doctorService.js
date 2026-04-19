const doctors = [
  {
    name: "Dr. Rahul Sharma",
    specialty: "Gastroenterologist",
    email: "rahul@gmail.com"
  },
  {
    name: "Dr. Priya Mehta",
    specialty: "Endocrinologist",
    email: "priya@gmail.com"
  },
  {
    name: "Dr. Aman Verma",
    specialty: "General Physician",
    email: "aman@gmail.com"
  }
];

const getDoctorType = (issues) => {
  if (!issues || !Array.isArray(issues)) return "General Physician";
  
  const issuesStr = issues.join(" ").toLowerCase();
  
  if (issuesStr.includes("ulcer") || issuesStr.includes("stomach") || issuesStr.includes("gastric")) {
    return "Gastroenterologist";
  }
  
  if (issuesStr.includes("glucose") || issuesStr.includes("diabetes") || issuesStr.includes("sugar")) {
    return "Endocrinologist";
  }
  
  if (issuesStr.includes("infection") || issuesStr.includes("fever") || issuesStr.includes("viral")) {
    return "General Physician";
  }
  
  return "General Physician";
};

const getDoctorsBySpecialty = (specialty) => {
  return doctors.filter(doc => doc.specialty === specialty);
};

module.exports = {
  getDoctorType,
  getDoctorsBySpecialty
};

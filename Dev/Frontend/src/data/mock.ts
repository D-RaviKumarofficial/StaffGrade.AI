import type {
  AnswerSheet,
  AppData,
  Examination,
  PaperStatus,
  QuestionEvaluation,
  Staff,
  Student
} from "../types";

export const DEPARTMENTS = [
  "Computer Science",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Business Administration",
  "Mathematics"
];

export const CLASS_LEVELS = [
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Grade 7",
  "Grade 8",
  "Grade 9",
  "Grade 10",
  "Grade 11",
  "Grade 12",
  "Undergraduate",
  "Postgraduate"
];

export const staffSeed: Staff[] = [
  {
    id: "STF-2001",
    name: "Dr. Sarah Khan",
    email: "sarah.khan@staffgrade.ai",
    department: "Computer Science",
    designation: "Associate Professor",
    status: "Active"
  },
  {
    id: "STF-2002",
    name: "Mr. Rashid Al Marri",
    email: "rashid.almarri@staffgrade.ai",
    department: "Electrical Engineering",
    designation: "Senior Lecturer",
    status: "Active"
  },
  {
    id: "STF-2003",
    name: "Ms. Aisha Rahman",
    email: "aisha.rahman@staffgrade.ai",
    department: "Business Administration",
    designation: "Lecturer",
    status: "Active"
  },
  {
    id: "STF-2004",
    name: "Dr. Vikram Nair",
    email: "vikram.nair@staffgrade.ai",
    department: "Mathematics",
    designation: "Professor",
    status: "Active"
  },
  {
    id: "STF-2005",
    name: "Mr. Omar Haddad",
    email: "omar.haddad@staffgrade.ai",
    department: "Mechanical Engineering",
    designation: "Lecturer",
    status: "On Leave"
  },
  {
    id: "STF-2006",
    name: "Ms. Layla Saeed",
    email: "layla.saeed@staffgrade.ai",
    department: "Computer Science",
    designation: "Lecturer",
    status: "Active"
  }
];

const studentNames = [
  ["Ahmed Al Mansoori", "Computer Science", "STF-2001"],
  ["Fatima Noor", "Computer Science", "STF-2001"],
  ["Rohan Mehta", "Computer Science", "STF-2006"],
  ["Sara Al Hashimi", "Computer Science", "STF-2006"],
  ["Yousef Karim", "Electrical Engineering", "STF-2002"],
  ["Priya Sharma", "Electrical Engineering", "STF-2002"],
  ["Khalid Bin Zayed", "Electrical Engineering", "STF-2002"],
  ["Meera Krishnan", "Electrical Engineering", "STF-2002"],
  ["Lina Farouk", "Business Administration", "STF-2003"],
  ["Daniel Okafor", "Business Administration", "STF-2003"],
  ["Huda Al Suwaidi", "Business Administration", "STF-2003"],
  ["Arjun Patel", "Business Administration", "STF-2003"],
  ["Noura Al Ali", "Mathematics", "STF-2004"],
  ["Tariq Hassan", "Mathematics", "STF-2004"],
  ["Emily Chen", "Mathematics", "STF-2004"],
  ["Zainab Idris", "Mathematics", "STF-2004"],
  ["Faisal Al Nuaimi", "Mechanical Engineering", "STF-2005"],
  ["Ananya Rao", "Mechanical Engineering", "STF-2005"],
  ["Mohammed Saeed", "Mechanical Engineering", "STF-2005"],
  ["Ayesha Siddiqui", "Mechanical Engineering", "STF-2005"],
  ["Lucas Fernandes", "Computer Science", "STF-2001"],
  ["Salma Al Marzooqi", "Electrical Engineering", "STF-2002"],
  ["Aditya Verma", "Business Administration", "STF-2003"],
  ["Reem Al Kaabi", "Computer Science", "STF-2006"]
];

export const studentsSeed: Student[] = studentNames.map(([name, department, staffId], index) => {
  const n = index + 1;
  const levels = ["Grade 10", "Grade 11", "Grade 12", "Undergraduate"];
  return {
    id: `STU-${1001 + index}`,
    name,
    email: `${name.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "")}@student.staffgrade.ai`,
    department,
    gradeLevel: levels[index % levels.length],
    assignedStaffId: staffId,
    status: n === 19 ? "Inactive" : "Active"
  };
});

const examSeed: Examination[] = [
  {
    id: "EXM-3001",
    name: "Data Structures & Algorithms — Midterm",
    subject: "Data Structures",
    department: "Computer Science",
    gradeLevel: "Undergraduate",
    examDate: "2026-01-18",
    maxMarks: 100,
    staffId: "STF-2001",
    questionPaper: "DSA_Midterm_QP_2026.pdf",
    answerKey: "DSA_Midterm_AnswerKey.pdf",
    rubric: "DSA_Midterm_Rubric.pdf",
    status: "Completed",
    createdAt: "2026-01-05"
  },
  {
    id: "EXM-3002",
    name: "Database Systems — Unit Test 2",
    subject: "Database Systems",
    department: "Computer Science",
    gradeLevel: "Undergraduate",
    examDate: "2026-02-09",
    maxMarks: 50,
    staffId: "STF-2006",
    questionPaper: "DBMS_UT2_QP.pdf",
    answerKey: "DBMS_UT2_AnswerKey.pdf",
    rubric: "DBMS_UT2_Rubric.pdf",
    status: "In Progress",
    createdAt: "2026-01-28"
  },
  {
    id: "EXM-3003",
    name: "Circuit Analysis — Final",
    subject: "Circuit Analysis",
    department: "Electrical Engineering",
    gradeLevel: "Grade 12",
    examDate: "2026-02-14",
    maxMarks: 100,
    staffId: "STF-2002",
    questionPaper: "Circuit_Final_QP.pdf",
    answerKey: "Circuit_Final_AnswerKey.pdf",
    rubric: "Circuit_Final_Rubric.pdf",
    status: "In Progress",
    createdAt: "2026-02-01"
  },
  {
    id: "EXM-3004",
    name: "Principles of Marketing — Quiz",
    subject: "Marketing",
    department: "Business Administration",
    gradeLevel: "Grade 12",
    examDate: "2026-01-25",
    maxMarks: 30,
    staffId: "STF-2003",
    questionPaper: "Marketing_Quiz_QP.pdf",
    answerKey: "Marketing_Quiz_AnswerKey.pdf",
    rubric: "Marketing_Quiz_Rubric.pdf",
    status: "Completed",
    createdAt: "2026-01-12"
  },
  {
    id: "EXM-3005",
    name: "Linear Algebra — Midterm",
    subject: "Linear Algebra",
    department: "Mathematics",
    gradeLevel: "Grade 11",
    examDate: "2026-02-20",
    maxMarks: 100,
    staffId: "STF-2004",
    questionPaper: "LinAlg_Midterm_QP.pdf",
    answerKey: "LinAlg_Midterm_AnswerKey.pdf",
    rubric: "LinAlg_Midterm_Rubric.pdf",
    status: "Draft",
    createdAt: "2026-02-06"
  },
  {
    id: "EXM-3006",
    name: "Thermodynamics — End Semester",
    subject: "Thermodynamics",
    department: "Mechanical Engineering",
    gradeLevel: "Undergraduate",
    examDate: "2026-01-30",
    maxMarks: 100,
    staffId: "STF-2005",
    questionPaper: "Thermo_EndSem_QP.pdf",
    answerKey: "Thermo_EndSem_AnswerKey.pdf",
    rubric: "Thermo_EndSem_Rubric.pdf",
    status: "Completed",
    createdAt: "2026-01-15"
  },
  {
    id: "EXM-3007",
    name: "Operating Systems — Practical",
    subject: "Operating Systems",
    department: "Computer Science",
    gradeLevel: "Undergraduate",
    examDate: "2026-02-24",
    maxMarks: 50,
    staffId: "STF-2001",
    questionPaper: "OS_Practical_QP.pdf",
    answerKey: "OS_Practical_AnswerKey.pdf",
    rubric: "OS_Practical_Rubric.pdf",
    status: "In Progress",
    createdAt: "2026-02-10"
  }
];

export const examinationsSeed = examSeed;

const questionBank: Record<string, QuestionEvaluation[]> = {
  "EXM-3001": [
    {
      id: 1,
      question: "Explain the time complexity of Quick Sort in the average and worst case.",
      studentAnswer:
        "Average case is O(n log n) because the pivot splits the array roughly in half each time. Worst case is O(n^2) when the pivot is always the smallest or largest element.",
      expectedAnswer:
        "Average O(n log n) due to balanced partitioning; worst case O(n^2) when partitions are highly unbalanced.",
      aiFeedback:
        "Complete and accurate. Add a note on how random pivot selection mitigates the worst case.",
      maxMarks: 20,
      awardedMarks: 18
    },
    {
      id: 2,
      question: "Compare a stack and a queue with one real-world use case each.",
      studentAnswer:
        "A stack follows LIFO, like undo operations in an editor. A queue follows FIFO, like a printer job queue.",
      expectedAnswer:
        "Stack LIFO (undo, call stack); Queue FIFO (printer, task scheduling).",
      aiFeedback: "Both definitions and examples correctly identify LIFO/FIFO behaviour.",
      maxMarks: 20,
      awardedMarks: 19
    },
    {
      id: 3,
      question: "Write the algorithm to detect a cycle in a linked list.",
      studentAnswer:
        "Use Floyd's cycle detection: slow and fast pointers. Move slow by one and fast by two; if they meet there is a cycle.",
      expectedAnswer:
        "Floyd's tortoise and hare algorithm: slow pointer increments by 1, fast by 2; meeting indicates a cycle.",
      aiFeedback:
        "Correctly describes Floyd's algorithm. Complexity analysis (O(n) time, O(1) space) is missing.",
      maxMarks: 25,
      awardedMarks: 21
    },
    {
      id: 4,
      question: "Describe how a hash table handles collisions.",
      studentAnswer:
        "Collisions can be handled with chaining, where each bucket stores a list, or open addressing which probes for the next empty slot.",
      expectedAnswer:
        "Chaining (linked lists in buckets) or open addressing (linear/quadratic probing, double hashing).",
      aiFeedback: "Concise and correct, covering both major strategies.",
      maxMarks: 20,
      awardedMarks: 18
    },
    {
      id: 5,
      question: "Define Big-O notation and why it is used.",
      studentAnswer:
        "Big-O describes the upper bound of an algorithm's growth rate as input size grows, used to compare efficiency independent of hardware.",
      expectedAnswer:
        "Asymptotic upper bound on growth rate used to compare algorithm efficiency independent of hardware.",
      aiFeedback: "Accurate definition with a good justification of its purpose.",
      maxMarks: 15,
      awardedMarks: 14
    }
  ],
  "EXM-3002": [
    {
      id: 1,
      question: "Differentiate between a primary key and a foreign key.",
      studentAnswer:
        "A primary key uniquely identifies a row. A foreign key references the primary key of another table to enforce referential integrity.",
      expectedAnswer:
        "Primary key uniquely identifies records; foreign key references another table's primary key.",
      aiFeedback: "Both definitions correct with mention of referential integrity.",
      maxMarks: 10,
      awardedMarks: 9
    },
    {
      id: 2,
      question: "Write the SQL to find the second highest salary from an Employee table.",
      studentAnswer:
        "SELECT MAX(salary) FROM Employee WHERE salary < (SELECT MAX(salary) FROM Employee);",
      expectedAnswer:
        "SELECT MAX(salary) FROM Employee WHERE salary < (SELECT MAX(salary) FROM Employee);",
      aiFeedback: "Correct query. Could also be solved with ORDER BY ... LIMIT/OFFSET.",
      maxMarks: 15,
      awardedMarks: 15
    },
    {
      id: 3,
      question: "Explain normalization and its benefits.",
      studentAnswer:
        "Normalization organizes data to reduce redundancy and avoid update anomalies by splitting tables and defining relationships.",
      expectedAnswer:
        "Process of organizing columns/relations to minimise redundancy and prevent insert/update/delete anomalies.",
      aiFeedback: "Good explanation; naming the normal forms would strengthen the answer.",
      maxMarks: 12,
      awardedMarks: 10
    },
    {
      id: 4,
      question: "What is an index and when should it be avoided?",
      studentAnswer:
        "An index speeds up lookups. Avoid on tables with heavy writes or very low-cardinality columns since it adds write overhead.",
      expectedAnswer:
        "Index accelerates reads; avoid on write-heavy tables or low-selectivity columns due to overhead.",
      aiFeedback: "Excellent, covers both performance trade-offs.",
      maxMarks: 13,
      awardedMarks: 12
    }
  ],
  "EXM-3003": [
    {
      id: 1,
      question: "State Kirchhoff's Voltage Law and apply it to a single loop.",
      studentAnswer:
        "The sum of voltage drops around a closed loop is zero. For a loop with a 10V source and two resistors, 10 = I(R1 + R2).",
      expectedAnswer:
        "Algebraic sum of voltages around any closed loop is zero; 10 = I(R1+R2) for a series loop.",
      aiFeedback: "Correct statement and valid application.",
      maxMarks: 20,
      awardedMarks: 18
    },
    {
      id: 2,
      question: "Calculate the equivalent resistance of two 10Ω resistors in parallel.",
      studentAnswer: "1/Req = 1/10 + 1/10 = 2/10, so Req = 5Ω.",
      expectedAnswer: "Req = (10×10)/(10+10) = 5Ω.",
      aiFeedback: "Correct numerical result.",
      maxMarks: 20,
      awardedMarks: 20
    },
    {
      id: 3,
      question: "Explain the difference between a capacitor and an inductor.",
      studentAnswer:
        "A capacitor stores energy in an electric field and opposes voltage changes. An inductor stores energy in a magnetic field and opposes current changes.",
      expectedAnswer:
        "Capacitor stores energy in electric field, opposes voltage change; inductor stores energy in magnetic field, opposes current change.",
      aiFeedback: "Accurate and well-structured comparison.",
      maxMarks: 25,
      awardedMarks: 23
    },
    {
      id: 4,
      question: "Describe the Thevenin equivalent circuit method.",
      studentAnswer:
        "Replace a network with a voltage source in series with a resistance. Find Vth as open-circuit voltage and Rth by turning off sources and measuring resistance.",
      expectedAnswer:
        "Reduce network to Vth (open-circuit voltage) in series with Rth (resistance with sources deactivated).",
      aiFeedback: "Core concept correct; a worked example would help.",
      maxMarks: 20,
      awardedMarks: 17
    },
    {
      id: 5,
      question: "What is resonance in an RLC series circuit?",
      studentAnswer:
        "Resonance occurs when inductive and capacitive reactances cancel, at f = 1/(2π√LC), giving minimum impedance.",
      expectedAnswer:
        "XL = XC at f = 1/(2π√LC); impedance is minimum and current maximum.",
      aiFeedback: "Correct formula and characteristic of resonance.",
      maxMarks: 15,
      awardedMarks: 14
    }
  ],
  "EXM-3004": [
    {
      id: 1,
      question: "Define market segmentation and give an example.",
      studentAnswer:
        "Dividing a broad market into groups with similar needs, e.g. segmenting by age for a fitness app to target young professionals.",
      expectedAnswer:
        "Splitting a market into distinct groups with shared characteristics; example-based.",
      aiFeedback: "Clear definition with a relevant example.",
      maxMarks: 10,
      awardedMarks: 9
    },
    {
      id: 2,
      question: "Explain the 4 Ps of the marketing mix.",
      studentAnswer:
        "Product, Price, Place, Promotion: the key levers a business controls to position an offering.",
      expectedAnswer:
        "Product, Price, Place, Promotion — controllable marketing variables.",
      aiFeedback: "Correct but the answer could expand on each element briefly.",
      maxMarks: 12,
      awardedMarks: 9
    },
    {
      id: 3,
      question: "What is a unique selling proposition (USP)?",
      studentAnswer:
        "A differentiator that makes a product stand out from competitors and is communicated to customers.",
      expectedAnswer:
        "A distinctive factor that differentiates a product and is communicated in marketing.",
      aiFeedback: "Accurate. Consider adding a brand example.",
      maxMarks: 8,
      awardedMarks: 7
    }
  ],
  "EXM-3006": [
    {
      id: 1,
      question: "State the first law of thermodynamics.",
      studentAnswer:
        "Energy cannot be created or destroyed; for a closed system, ΔU = Q − W.",
      expectedAnswer: "Energy conservation: ΔU = Q − W for a closed system.",
      aiFeedback: "Correct statement and equation.",
      maxMarks: 20,
      awardedMarks: 19
    },
    {
      id: 2,
      question: "Explain the difference between a heat engine and a refrigerator.",
      studentAnswer:
        "A heat engine converts heat into work with efficiency below Carnot. A refrigerator moves heat from cold to hot using external work.",
      expectedAnswer:
        "Heat engine produces work from heat; refrigerator transfers heat from low to high temperature using work input.",
      aiFeedback: "Correct qualitative distinction.",
      maxMarks: 25,
      awardedMarks: 22
    },
    {
      id: 3,
      question: "Define entropy and state the second law.",
      studentAnswer:
        "Entropy is a measure of disorder. The second law says total entropy of an isolated system never decreases.",
      expectedAnswer:
        "Entropy measures disorder; second law: total entropy of an isolated system does not decrease.",
      aiFeedback: "Accurate definition and statement of the law.",
      maxMarks: 25,
      awardedMarks: 23
    },
    {
      id: 4,
      question: "What is the Carnot efficiency of an engine operating between 300K and 600K?",
      studentAnswer: "η = 1 − Tc/Th = 1 − 300/600 = 0.5, i.e. 50%.",
      expectedAnswer: "η = 1 − 300/600 = 50%.",
      aiFeedback: "Correct calculation.",
      maxMarks: 30,
      awardedMarks: 30
    }
  ],
  "EXM-3007": [
    {
      id: 1,
      question: "Explain the difference between a process and a thread.",
      studentAnswer:
        "A process has its own memory space; threads share the memory of their parent process and are lighter to switch.",
      expectedAnswer:
        "Process = independent address space; thread = lightweight execution unit sharing process memory.",
      aiFeedback: "Correct and concise.",
      maxMarks: 15,
      awardedMarks: 14
    },
    {
      id: 2,
      question: "Describe a deadlock and the four conditions required for it.",
      studentAnswer:
        "Deadlock is a state where processes wait indefinitely. Conditions: mutual exclusion, hold and wait, no preemption, circular wait.",
      expectedAnswer:
        "Mutual exclusion, hold-and-wait, no preemption, circular wait.",
      aiFeedback: "All four conditions correctly listed.",
      maxMarks: 20,
      awardedMarks: 19
    },
    {
      id: 3,
      question: "What is virtual memory?",
      studentAnswer:
        "Virtual memory lets programs use more memory than physically available by paging data to disk and mapping virtual to physical addresses.",
      expectedAnswer:
        "Abstraction giving each process a large address space via paging and disk-backed memory.",
      aiFeedback: "Good explanation of paging and address translation.",
      maxMarks: 15,
      awardedMarks: 13
    }
  ]
};

const statusCycle: PaperStatus[] = [
  "Published",
  "Published",
  "Approved",
  "Pending Staff Review",
  "AI Evaluated",
  "Validation Failed",
  "Validating",
  "Uploaded"
];

const validationNotes = [
  "Student details and all pages verified.",
  "Answer sheet complete and clearly scanned.",
  "Register number could not be matched to the examination roster.",
  "Signature page missing — needs manual validation."
];

function buildQuestions(examId: string, maxMarks: number, factor: number): QuestionEvaluation[] {
  const bank = questionBank[examId] ?? questionBank["EXM-3001"];
  const bankTotal = bank.reduce((sum, q) => sum + q.maxMarks, 0);
  const scaled = bank.map((q) => {
    const scale = maxMarks / bankTotal;
    const scaledMax = Math.round(q.maxMarks * scale);
    const ratio = Math.min(1, Math.max(0, (q.awardedMarks / q.maxMarks) * factor));
    return {
      ...q,
      maxMarks: scaledMax,
      awardedMarks: Math.round(scaledMax * ratio)
    };
  });
  if (scaled.length) {
    const diff = maxMarks - scaled.reduce((sum, q) => sum + q.maxMarks, 0);
    if (diff !== 0) {
      const last = scaled[scaled.length - 1];
      last.maxMarks = Math.max(1, last.maxMarks + diff);
      last.awardedMarks = Math.min(last.awardedMarks, last.maxMarks);
    }
  }
  return scaled;
}

function makeSheets(): AnswerSheet[] {
  const sheets: AnswerSheet[] = [];
  let counter = 0;
  examinationsSeed.forEach((exam) => {
    if (exam.status === "Draft") return;
    const roster = studentsSeed.filter(
      (s) => s.department === exam.department && s.status === "Active"
    );
    const enrolled = roster.length ? roster : studentsSeed.slice(0, 4);
    enrolled.forEach((student, index) => {
      const status = statusCycle[(counter + index) % statusCycle.length];
      const factor = 0.72 + (((counter + index) * 7) % 26) / 100;
      const questions = buildQuestions(exam.id, exam.maxMarks, factor);
      const aiMarks = questions.reduce((sum, q) => sum + q.awardedMarks, 0);
      const maxMarks = questions.reduce((sum, q) => sum + q.maxMarks, 0);
      const reviewed = ["Approved", "Published", "Pending Staff Review"].includes(status);
      const published = status === "Published";
      sheets.push({
        id: `SHT-${5001 + counter}`,
        examId: exam.id,
        studentId: student.id,
        studentName: student.name,
        registerNumber: `REG-2026-${String(101 + counter).padStart(4, "0")}`,
        fileName: `${student.name.replace(/\s+/g, "_")}_${exam.subject.replace(/\s+/g, "")}.pdf`,
        status,
        aiMarks,
        maxMarks,
        percentage: Math.round((aiMarks / maxMarks) * 100),
        questions,
        staffComment: reviewed
          ? "Reviewed and verified by staff. AI marks are consistent with the rubric."
          : "",
        uploadedAt: new Date(Date.UTC(2026, 1, 12 + (counter % 10), 9, 30)).toISOString(),
        reviewedAt: reviewed
          ? new Date(Date.UTC(2026, 1, 18 + (counter % 8), 14, 10)).toISOString()
          : null,
        publishedAt: published
          ? new Date(Date.UTC(2026, 1, 20 + (counter % 6), 11, 0)).toISOString()
          : null,
        validationNote: status === "Validation Failed" ? validationNotes[2] : validationNotes[0]
      });
      counter += 1;
    });
  });
  return sheets;
}

export function createEvaluation(
  exam: Examination,
  factor: number
): { questions: QuestionEvaluation[]; aiMarks: number; maxMarks: number } {
  const questions = buildQuestions(exam.id, exam.maxMarks, factor);
  const aiMarks = questions.reduce((sum, q) => sum + q.awardedMarks, 0);
  const maxMarks = questions.reduce((sum, q) => sum + q.maxMarks, 0);
  return { questions, aiMarks, maxMarks };
}

export const answerSheetsSeed = makeSheets();

export const dataSeed: AppData = {
  staff: staffSeed,
  students: studentsSeed,
  examinations: examinationsSeed,
  answerSheets: answerSheetsSeed
};

export interface MockAccount {
  email: string;
  password: string;
  role: "admin" | "staff" | "student";
  name: string;
  linkedId?: string;
}

export const mockAccounts: MockAccount[] = [
  {
    email: "admin@staffgrade.ai",
    password: "admin123",
    role: "admin",
    name: "Amina Al Farsi"
  },
  {
    email: "sarah.khan@staffgrade.ai",
    password: "staff123",
    role: "staff",
    name: "Dr. Sarah Khan",
    linkedId: "STF-2001"
  },
  {
    email: "ahmed.al.mansoori@student.staffgrade.ai",
    password: "student123",
    role: "student",
    name: "Ahmed Al Mansoori",
    linkedId: "STU-1001"
  }
];

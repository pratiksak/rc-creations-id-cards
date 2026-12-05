// Hand-written mirrors of the Pydantic models in backend/models/ — nothing infers
// across the HTTP boundary, so keep these in sync with the Python side in the same edit.

export type Orientation = "landscape" | "portrait";
export type SubmittedBy = "student" | "teacher" | "parent";

// mirrors models/auth.py::MeResponse
export interface Me {
  username: string;
}

// mirrors models/school.py::School
export interface School {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  logo: string | null;
  card_color: string;
  orientation: Orientation;
  principal_name: string;
  principal_signature: string | null;
  body_color: string;
  label_color: string;
  value_color: string;
  link_code: string;
  created_at: string;
  student_count: number;
}

// mirrors models/school.py::SchoolCreate (also the PUT body)
export interface SchoolInput {
  name: string;
  address: string;
  phone: string;
  email: string;
  logo: string | null;
  card_color: string;
  orientation: Orientation;
  principal_name: string;
  principal_signature: string | null;
  body_color: string;
  label_color: string;
  value_color: string;
}

// mirrors models/school.py::PublicSchool
export interface PublicSchool {
  name: string;
  address: string;
  logo: string | null;
  link_code: string;
  card_color: string;
  orientation: Orientation;
  principal_name: string;
  principal_signature: string | null;
  body_color: string;
  label_color: string;
  value_color: string;
}

// mirrors models/student.py::Student
export interface Student {
  id: string;
  school_id: string;
  name: string;
  class_name: string;
  roll_no: string;
  dob: string;
  photo: string | null;
  submitted_by: SubmittedBy;
  contact_no: string;
  address: string;
  blood_group: string;
  created_at: string;
}

// mirrors models/student.py::StudentCreate
export interface StudentInput {
  name: string;
  class_name: string;
  roll_no: string;
  dob: string;
  photo: string | null;
  submitted_by: SubmittedBy;
  contact_no: string;
  address: string;
  blood_group: string;
}

// mirrors models/student.py::ClassSummary
export interface ClassSummary {
  class_name: string;
  count: number;
}

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

export const SUBMITTED_BY_LABEL: Record<SubmittedBy, string> = {
  student: "Student",
  teacher: "Teacher",
  parent: "Parent",
};

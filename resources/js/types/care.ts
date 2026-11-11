export type Option = { id: number; name: string };
export type Paginated<T> = {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    total?: number;
    current_page?: number;
};
export type CaregiverCard = {
    id: number;
    name: string;
    biography: string;
    service_area: string;
    years_experience: number;
    is_demo: boolean;
    photo_url: string | null;
    skills: Option[];
    services: Option[];
    qualifications: { title: string; issuer: string }[];
    availability: { weekday: number; starts_at: string; ends_at: string }[];
};
export type Booking = {
    status_reason?: string | null;
    id: number;
    status: string;
    caregiver_name: string;
    caregiver_user_id: number;
    family_name: string;
    family_id: number;
    elderly_name: string;
    elderly_id: number;
    service: string;
    requirements: string;
    starts_at: string;
    ends_at: string;
    appointment_id: number | null;
    conversation_id: number | null;
    can_message: boolean;
};
export type Appointment = Booking & {
    appointment_id: number;
    appointment_status: string;
    proposed_start: string | null;
    proposed_end: string | null;
    proposed_by: number | null;
    change_reason: string | null;
    can_record: boolean;
};
export type Elderly = {
    id: number;
    full_name: string;
    date_of_birth: string;
    address: string;
    emergency_contact: string;
    care_instructions: string | null;
    archived_at?: string | null;
    needs?: Option[];
    care_needs?: number[];
};

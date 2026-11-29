import { describe, it, expect } from 'vitest';
import { renderInvoiceHtml } from '../printing/templates/invoice.html';
import { renderPrescriptionHtml } from '../printing/templates/prescription.html';
import { renderVitalsSheetHtml } from '../printing/templates/vitals-sheet.html';
import { renderHospitalLogo } from '../printing/utils/renderLogo';
import { HOSPITAL_NAME_DEFAULT, HOSPITAL_TAGLINE_DEFAULT } from '../../shared/constants/hospitalLogo';
import { InvoiceStatus, Gender } from '../../shared/constants/enums';

const mockHospital: any = {
  id: 'default_config',
  hospitalName: HOSPITAL_NAME_DEFAULT,
  tagline: HOSPITAL_TAGLINE_DEFAULT,
  address: 'Tehsil Wala Gala, Near Hamid Super Store, Nowshera Virkan',
  city: 'Gujranwala',
  phone: '+92 320 8474744',
  email: 'contact@cityhospital.org',
  website: 'www.cityhospital.org',
  taxNumber: 'TX-984210-CH',
  currencySymbol: 'Rs.',
  logoBase64: null,
};

const mockPatient: any = {
  id: 'p-1',
  mrn: 'MRN-2026-000001',
  fullName: 'John Doe',
  gender: Gender.MALE,
  age: 35,
  phone: '+92 300 1234567',
  bloodGroup: 'B_POSITIVE' as const,
  allergies: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('Print & PDF Template Logo Rendering', () => {
  it('renderHospitalLogo should generate inline SVG emblem with specified dimensions', () => {
    const logoHtml = renderHospitalLogo(null, 54);
    expect(logoHtml).toContain('<svg');
    expect(logoHtml).toContain('viewBox="0 0 1000 1000"');
    expect(logoHtml).toContain('width="54"');
    expect(logoHtml).toContain('height="54"');
    expect(logoHtml).toContain('class="hospital-logo-svg"');
  });

  it('renderInvoiceHtml should embed the updated hospital logo and name for PDF output', () => {
    const html = renderInvoiceHtml({
      hospital: mockHospital,
      invoice: {
        id: 'inv-1',
        invoiceNumber: 'INV-2026-000001',
        patientId: 'p-1',
        patient: mockPatient,
        status: InvoiceStatus.PAID,
        subtotal: 1500,
        discountTotal: 0,
        taxTotal: 0,
        grandTotal: 1500,
        paidTotal: 1500,
        balanceTotal: 0,
        createdAt: new Date().toISOString(),
        items: [],
        payments: [],
      } as any,
    });

    expect(html).toContain('City General &amp; Maternity Hospital');
    expect(html).toContain('Excellence in Health Care');
    expect(html).toContain('class="hospital-logo-svg"');
    expect(html).toContain('viewBox="0 0 1000 1000"');
  });

  it('renderPrescriptionHtml should embed the updated hospital logo in prescription header', () => {
    const html = renderPrescriptionHtml({
      hospital: mockHospital,
      patient: mockPatient,
      prescription: {
        id: 'rx-1',
        prescriptionNo: 'RX-2026-000001',
        patientId: 'p-1',
        doctorName: 'Dr. Sarah Jenkins',
        doctorSpecialty: 'Cardiology',
        createdAt: new Date().toISOString(),
        items: [],
      } as any,
      vitals: null,
    });

    expect(html).toContain('City General &amp; Maternity Hospital');
    expect(html).toContain('Excellence in Health Care');
    expect(html).toContain('class="hospital-logo-svg"');
    expect(html).toContain('viewBox="0 0 1000 1000"');
  });

  it('renderVitalsSheetHtml should embed the updated hospital logo in triage sheet header', () => {
    const html = renderVitalsSheetHtml({
      hospital: mockHospital,
      patient: mockPatient,
      visit: {
        id: 'v-1',
        tokenNumber: 42,
        patientId: 'p-1',
        visitDateTime: new Date().toISOString(),
        status: 'WAITING' as any,
      } as any,
      vitals: null,
    });

    expect(html).toContain('City General &amp; Maternity Hospital');
    expect(html).toContain('Excellence in Health Care');
    expect(html).toContain('class="hospital-logo-svg"');
    expect(html).toContain('viewBox="0 0 1000 1000"');
  });
});

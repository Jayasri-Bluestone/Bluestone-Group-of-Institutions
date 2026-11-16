import React from 'react';
import SEO from '../SEO';

const PrivacyPolicy = () => {
  const sections = [
    { id: 'app-info', title: 'Application Info' },
    { id: 'collection', title: 'Information We Collect' },
    { id: 'permissions', title: 'Permissions Used' },
    { id: 'usage', title: 'How We Use Info' },
    { id: 'sharing', title: 'How We Share Info' },
    { id: 'security', title: 'Storage & Security' },
    { id: 'retention', title: 'Data Retention' },
    { id: 'deletion', title: 'Account Deletion' },
    { id: 'children', title: 'Children\'s Privacy' },
    { id: 'third-party', title: 'Third-Party Services' },
    { id: 'international', title: 'International Transfers' },
    { id: 'changes', title: 'Changes to Policy' },
    { id: 'contact', title: 'Contact Us' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 py-24 px-4">
      <SEO 
        title="Privacy Policy" 
        description="Read the privacy policy of Bluestone Hub to understand how we collect, use, and protect your personal information."
      />
      <div className="max-w-5xl mx-auto bg-white shadow-md rounded-lg overflow-hidden border border-gray-200">
        
        {/* Header Section */}
        <header className="bg-slate-900 p-8 text-white text-center">
          <h1 className="text-3xl font-extrabold tracking-tight">Privacy Policy for Bluestone Hub</h1>
          <p className="mt-2 text-slate-400">Last Updated: 27 June 2026</p>
        </header>

        <div className="flex flex-col lg:flex-row">
          {/* Sidebar Nav */}
          <nav className="lg:w-1/4 bg-slate-50 p-6 border-b lg:border-r border-gray-200 hidden lg:block">
            <h3 className="text-xs uppercase font-bold text-slate-500 mb-4 tracking-widest">Navigation</h3>
            <ul className="space-y-3 sticky top-6">
              {sections.map(s => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-sm text-slate-600 hover:text-blue-600 transition-colors">{s.title}</a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Content Area */}
          <main className="lg:w-3/4 p-8 md:p-12 text-slate-700 leading-relaxed overflow-y-auto">
            
            <section className="mb-8">
              <p className="text-slate-600 mb-4">
                This Privacy Policy explains how BGOI ("we", "our", or "us"), operating as Bluestone Group Of Institutions, collects, uses, stores, and protects your information when you use the Bluestone Hub mobile application ("App").
              </p>
            </section>

            {/* 1. Application and Developer Information */}
            <section id="app-info" className="mb-12 border-t pt-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">1. Application and Developer Information</h2>
              <ul className="space-y-2 text-sm text-slate-600">
                <li><strong>App Name:</strong> Bluestone Hub</li>
                <li><strong>Application ID (Package Name):</strong> com.bluestonegroupofinstitutions.mobile</li>
                <li><strong>Google Play Developer Name:</strong> BGOI</li>
                <li><strong>Operating Organization:</strong> Bluestone Group Of Institutions</li>
                <li><strong>Website:</strong> <a href="https://bluestonegroupofinstitutions.com" className="text-blue-600 hover:underline">https://bluestonegroupofinstitutions.com</a></li>
                <li><strong>Contact Email:</strong> <a href="mailto:info@bluestonegroupofinstitutions.com" className="text-blue-600 hover:underline">info@bluestonegroupofinstitutions.com</a></li>
                <li><strong>Address:</strong> 2nd Floor, Renaissance Terrace, 126L, Coimbatore, Tamil Nadu – 641018, India.</li>
              </ul>
              <p className="mt-4 text-sm">Bluestone Hub is an educational and institutional mobile application designed for students, parents, faculty, and staff of Bluestone Group Of Institutions.</p>
            </section>

            {/* 2. Information We Collect */}
            <section id="collection" className="mb-12 border-t pt-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">2. Information We Collect</h2>
              <p className="mb-4">We may collect the following categories of information:</p>
              
              <h3 className="font-bold text-slate-800 mb-2">Personal Information</h3>
              <ul className="list-disc ml-6 mb-4 space-y-1 text-sm text-slate-600">
                <li>Full name</li>
                <li>Email address</li>
                <li>Phone number</li>
                <li>Student details</li>
                <li>Parent or guardian details</li>
                <li>Profile photograph (if uploaded)</li>
                <li>Account login information</li>
              </ul>

              <h3 className="font-bold text-slate-800 mb-2">Device and Usage Information</h3>
              <ul className="list-disc ml-6 space-y-1 text-sm text-slate-600">
                <li>Device type and operating system</li>
                <li>IP address</li>
                <li>Device identifiers</li>
                <li>App usage information</li>
                <li>Diagnostic and crash information</li>
                <li>Log information</li>
              </ul>
            </section>

            {/* 3. Permissions Used by the App */}
            <section id="permissions" className="mb-12 border-t pt-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">3. Permissions Used by the App</h2>
              <div className="space-y-4 text-sm text-slate-600">
                <div>
                  <h4 className="font-bold text-slate-800">Internet Permission</h4>
                  <p>Used to connect to our servers and synchronize application data.</p>
                </div>
                <div>
                  <h4 className="font-bold text-slate-800">Camera Permission</h4>
                  <p>Used to capture and upload photos, profile pictures, assignments, or other content selected by the user.</p>
                </div>
                <div>
                  <h4 className="font-bold text-slate-800">Storage Permission</h4>
                  <p className="mb-1">Used to:</p>
                  <ul className="list-disc ml-6 space-y-1">
                    <li>Upload files and images.</li>
                    <li>Download documents and PDFs.</li>
                    <li>Save files generated by the application.</li>
                  </ul>
                </div>
              </div>
              <p className="mt-4 text-sm font-medium text-slate-700">You may change or revoke these permissions at any time through your device settings.</p>
            </section>

            {/* 4. How We Use Your Information */}
            <section id="usage" className="mb-12 border-t pt-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">4. How We Use Your Information</h2>
              <p className="mb-2">We use your information to:</p>
              <ul className="list-disc ml-6 space-y-1 text-sm text-slate-600">
                <li>Create and manage user accounts.</li>
                <li>Provide educational and institutional services.</li>
                <li>Enable communication between students, parents, and the institution.</li>
                <li>Deliver notifications and announcements.</li>
                <li>Respond to support requests.</li>
                <li>Improve application performance and user experience.</li>
                <li>Monitor usage and prevent unauthorized access or misuse.</li>
                <li>Comply with legal and regulatory requirements.</li>
              </ul>
            </section>

            {/* 5. How We Share Information */}
            <section id="sharing" className="mb-12 border-t pt-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">5. How We Share Information</h2>
              <p className="font-semibold text-slate-800 mb-4">We do not sell your personal information.</p>
              <p className="mb-2">We may share information only in the following circumstances:</p>

              <h3 className="font-bold text-slate-800 mt-4 mb-2">Service Providers</h3>
              <p className="text-sm text-slate-600 mb-2">With trusted third-party providers that assist us with:</p>
              <ul className="list-disc ml-6 mb-4 space-y-1 text-sm text-slate-600">
                <li>Cloud hosting</li>
                <li>Data storage</li>
                <li>Email delivery</li>
                <li>Technical support</li>
                <li>Analytics and monitoring</li>
              </ul>
              <p className="text-sm text-slate-600 mb-4">These providers are required to protect your information and use it only for the services they provide to us.</p>

              <h3 className="font-bold text-slate-800 mb-2">Legal Requirements</h3>
              <p className="text-sm text-slate-600 mb-2">We may disclose information if required by law or when necessary to:</p>
              <ul className="list-disc ml-6 space-y-1 text-sm text-slate-600">
                <li>Comply with legal obligations.</li>
                <li>Protect the rights and safety of users.</li>
                <li>Prevent fraud or security incidents.</li>
                <li>Enforce our policies.</li>
              </ul>
            </section>

            {/* 6. Data Storage and Security */}
            <section id="security" className="mb-12 border-t pt-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">6. Data Storage and Security</h2>
              <p className="text-sm text-slate-600 mb-2">
                We implement reasonable administrative, technical, and physical safeguards to protect your information from unauthorized access, use, disclosure, alteration, or destruction.
              </p>
              <p className="text-sm text-slate-600">
                However, no method of electronic transmission or storage is completely secure, and we cannot guarantee absolute security.
              </p>
            </section>

            {/* 7. Data Retention */}
            <section id="retention" className="mb-12 border-t pt-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">7. Data Retention</h2>
              <p className="text-sm text-slate-600 mb-2">We retain personal information only for as long as necessary to:</p>
              <ul className="list-disc ml-6 mb-4 space-y-1 text-sm text-slate-600">
                <li>Provide our services.</li>
                <li>Fulfill educational and administrative requirements.</li>
                <li>Comply with legal obligations.</li>
                <li>Resolve disputes and enforce our agreements.</li>
              </ul>
              <p className="text-sm text-slate-600">When information is no longer required, it will be securely deleted or anonymized.</p>
            </section>

            {/* 8. Account and Data Deletion */}
            <section id="deletion" className="mb-12 border-t pt-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">8. Account and Data Deletion</h2>
              <p className="text-sm text-slate-600 mb-4">You have the right to request deletion of your account and personal information.</p>
              <div className="bg-slate-50 p-6 rounded-lg border border-gray-200 text-sm text-slate-700">
                <p className="mb-2">To request deletion, please contact us at:</p>
                <p className="font-semibold mb-4">Email: <a href="mailto:info@bluestonegroupofinstitutions.com" className="text-blue-600 hover:underline">info@bluestonegroupofinstitutions.com</a></p>
                <p className="mb-2">Please include:</p>
                <ul className="list-disc ml-6 mb-4 space-y-1">
                  <li>Your full name</li>
                  <li>Registered email address</li>
                  <li>Student ID or other identifying information</li>
                </ul>
                <p>We will process verified deletion requests within a reasonable period, subject to legal or institutional record retention requirements.</p>
              </div>
            </section>

            {/* 9. Children's Privacy */}
            <section id="children" className="mb-12 border-t pt-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">9. Children's Privacy</h2>
              <p className="text-sm text-slate-600 mb-2">
                Bluestone Hub is intended for use by students, parents, faculty, and staff of Bluestone Group Of Institutions.
              </p>
              <p className="text-sm text-slate-600 mb-2">
                If the application is used by children under the age of 13, such use occurs under the supervision and consent of parents, guardians, or the educational institution.
              </p>
              <p className="text-sm text-slate-600">
                If we become aware that personal information has been collected from a child without appropriate consent, we will take reasonable steps to delete such information promptly.
              </p>
            </section>

            {/* 10. Third-Party Services */}
            <section id="third-party" className="mb-12 border-t pt-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">10. Third-Party Services</h2>
              <p className="text-sm text-slate-600 mb-2">
                The application may use third-party services that may collect information in accordance with their own privacy policies, including services related to:
              </p>
              <ul className="list-disc ml-6 space-y-1 text-sm text-slate-600">
                <li>Cloud hosting</li>
                <li>Analytics</li>
                <li>Push notifications</li>
                <li>Authentication services</li>
              </ul>
            </section>

            {/* 11. International Data Transfers */}
            <section id="international" className="mb-12 border-t pt-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">11. International Data Transfers</h2>
              <p className="text-sm text-slate-600">
                Your information may be processed and stored on servers located outside your state or country. By using the application, you consent to such transfers, subject to appropriate safeguards.
              </p>
            </section>

            {/* 12. Changes to This Privacy Policy */}
            <section id="changes" className="mb-12 border-t pt-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">12. Changes to This Privacy Policy</h2>
              <p className="text-sm text-slate-600 mb-2">We may update this Privacy Policy from time to time.</p>
              <p className="text-sm text-slate-600 mb-2">Any changes will be posted on this page, and the "Last Updated" date will be revised accordingly.</p>
              <p className="text-sm text-slate-600">Continued use of the application after changes become effective constitutes acceptance of the updated Privacy Policy.</p>
            </section>

            {/* 13. Contact Us */}
            <section id="contact" className="mb-12 border-t pt-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">13. Contact Us</h2>
              <div className="text-sm text-slate-600 space-y-2">
                <p className="font-bold text-slate-800">BGOI (Operating as Bluestone Group Of Institutions)</p>
                <p><strong>Address:</strong><br />2nd Floor, Renaissance Terrace,<br />126L, Coimbatore, Tamil Nadu – 641018, India.</p>
                <p><strong>Email:</strong> <a href="mailto:info@bluestonegroupofinstitutions.com" className="text-blue-600 hover:underline">info@bluestonegroupofinstitutions.com</a></p>
                <p><strong>Website:</strong> <a href="https://bluestonegroupofinstitutions.com" className="text-blue-600 hover:underline">https://bluestonegroupofinstitutions.com</a></p>
              </div>
            </section>

            <footer className="mt-12 pt-8 border-t text-center">
              <p className="text-xs text-slate-400 mt-4">© 2026 BGOI / Bluestone Group Of Institutions. All Rights Reserved.</p>
            </footer>

          </main>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
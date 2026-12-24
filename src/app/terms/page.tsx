import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { linkClass } from "@/components/ui";

export default function TermsPage() {
  return (
    <>
      <Navbar />
      <main id="main" className="mx-auto max-w-3xl px-5 pt-10 sm:px-6 sm:pt-16">
        <h1 className="text-4xl font-extrabold tracking-tight">Terms of participation</h1>
        <div className="mt-6 max-w-2xl space-y-5 text-lg text-ink-muted">
          <p>
            By registering, you confirm the information provided is accurate to the best of your
            knowledge and consent to Innovation Club, Alffy (Alfinega) and your school using it to
            manage your membership, attendance, and participation in club activities.
          </p>
          <p>
            Registration fees, session times, and programme structure are set out in the parent
            information sheet provided at signup and may be updated between trimesters, with
            advance notice.
          </p>
          <p>
            Data collected is used solely for programme administration and is not sold or shared
            with third parties. Contact{" "}
            <a href="mailto:innovation@alfinega.com" className={linkClass}>
              innovation@alfinega.com
            </a>{" "}
            with any questions or requests regarding your data.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}

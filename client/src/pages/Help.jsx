
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  ChevronDown,
  FolderKanban,
  ClipboardList,
  PlayCircle,
  Bug,
  Settings,
  MessageCircle,
  LifeBuoy,
  Send,
  CheckCircle2,
  AlertCircle,
  UserRound,
  Mail,
} from "lucide-react";

import API from "../api/axios";

const faqs = [
  {
    question: "How do I create a new project?",
    answer:
      "Open Projects from the sidebar and click the Add Project button. Enter the project details, select its priority and status, and save it.",
  },
  {
    question: "How can I create a test case?",
    answer:
      "Open Test Cases, click Add Test Case, select a project, enter the test case title, description, steps and expected result, then save.",
  },
  {
    question: "How do I execute a test case?",
    answer:
      "Go to Test Execution, select a test case and project, record the actual result, and choose Passed, Failed or Blocked as the execution status.",
  },
  {
    question: "How can I report a bug?",
    answer:
      "Open Bugs and click Add Bug. Provide the bug title, description, project, steps to reproduce, expected result, actual result, severity and priority.",
  },
  {
    question: "Can I change my password?",
    answer:
      "Yes. Open Settings, select Change Password, enter your current password and your new password, then click Update Password.",
  },
  {
    question: "Does TestTrack support Dark Mode?",
    answer:
      "Yes. Go to Settings, open Appearance and select Dark Mode or Light Mode. Your selected preference is saved automatically.",
  },
  {
    question: "How do I update my profile?",
    answer:
      "Open Settings, select Profile Settings, update your name or email address, and click Save Changes.",
  },
];

const guides = [
  {
    title: "Projects Management",
    description: "Create, update and organize your testing projects.",
    icon: FolderKanban,
    link: "/projects",
  },
  {
    title: "Test Cases",
    description: "Write and manage test cases for your projects.",
    icon: ClipboardList,
    link: "/test-cases",
  },
  {
    title: "Test Execution",
    description: "Execute test cases and record testing results.",
    icon: PlayCircle,
    link: "/test-execution",
  },
  {
    title: "Bug Management",
    description: "Report, track and manage software defects.",
    icon: Bug,
    link: "/bugs",
  },
  {
    title: "Account Settings",
    description: "Manage your profile, password and appearance.",
    icon: Settings,
    link: "/settings",
  },
];

const Help = () => {
  const [search, setSearch] = useState("");
  const [openFaq, setOpenFaq] = useState(null);

  const [user, setUser] = useState({
    name: "",
    email: "",
  });

  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);

  const [formMessage, setFormMessage] = useState({
    type: "",
    text: "",
  });

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await API.get("/auth/me");

        setUser({
          name: response.data.user.name || "",
          email: response.data.user.email || "",
        });
      } catch (error) {
        setFormMessage({
          type: "error",
          text: "Could not load your account information. Please refresh the page.",
        });
      } finally {
        setProfileLoading(false);
      }
    };

    fetchUser();
  }, []);

  const filteredFaqs = faqs.filter((faq) => {
    const searchText = search.toLowerCase();

    return (
      faq.question.toLowerCase().includes(searchText) ||
      faq.answer.toLowerCase().includes(searchText)
    );
  });

  const handleSupportSubmit = async (e) => {
    e.preventDefault();

    if (subject.trim().length < 3) {
      setFormMessage({
        type: "error",
        text: "Subject must contain at least 3 characters.",
      });
      return;
    }

    if (message.trim().length < 10) {
      setFormMessage({
        type: "error",
        text: "Message must contain at least 10 characters.",
      });
      return;
    }

    setSubmitting(true);
    setFormMessage({ type: "", text: "" });

    try {
      const response = await API.post("/support", {
        subject: subject.trim(),
        message: message.trim(),
      });

      setFormMessage({
        type: "success",
        text:
          response.data.message ||
          "Your support request has been submitted successfully.",
      });

      setSubject("");
      setMessage("");
    } catch (error) {
      setFormMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          "Failed to submit your request. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="help-page">
      <div className="page-heading">
        <div>
          <h1>Help & Support</h1>
          <p>Find answers and learn how to use TestTrack.</p>
        </div>
      </div>

      <div className="help-hero">
        <div className="help-hero-icon">
          <LifeBuoy size={30} />
        </div>

        <h2>How can we help you?</h2>

        <p>
          Explore FAQs and guides to get the most out of TestTrack.
        </p>

        <div className="help-search">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search for help..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setOpenFaq(null);
            }}
          />
        </div>
      </div>

      <section className="help-section">
        <div className="help-section-heading">
          <div>
            <h2>Frequently Asked Questions</h2>
            <p>Quick answers to common questions.</p>
          </div>
        </div>

        <div className="faq-list">
          {filteredFaqs.length > 0 ? (
            filteredFaqs.map((faq, index) => (
              <div className="faq-item" key={faq.question}>
                <button
                  type="button"
                  className="faq-question"
                  onClick={() =>
                    setOpenFaq(openFaq === index ? null : index)
                  }
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    size={19}
                    className={openFaq === index ? "rotated" : ""}
                  />
                </button>

                {openFaq === index && (
                  <div className="faq-answer">{faq.answer}</div>
                )}
              </div>
            ))
          ) : (
            <div className="help-empty">
              No matching FAQs found. Try another search.
            </div>
          )}
        </div>
      </section>

      <section className="help-section">
        <div className="help-section-heading">
          <div>
            <h2>Quick User Guide</h2>
            <p>Explore the main modules of TestTrack.</p>
          </div>
        </div>

        <div className="help-guide-grid">
          {guides.map((guide) => {
            const Icon = guide.icon;

            return (
              <Link
                to={guide.link}
                className="help-guide-card"
                key={guide.title}
              >
                <div className="help-guide-icon">
                  <Icon size={21} />
                </div>

                <div>
                  <h3>{guide.title}</h3>
                  <p>{guide.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="help-contact help-contact-form-section">
        <div className="help-contact-title">
          <div className="help-contact-icon">
            <MessageCircle size={25} />
          </div>

          <div>
            <h2>Contact Support</h2>
            <p>
              Facing an issue? Send us a message and we'll keep your
              support request on record.
            </p>
          </div>
        </div>

        {formMessage.text && (
          <div className={`help-form-message ${formMessage.type}`}>
            {formMessage.type === "success" ? (
              <CheckCircle2 size={19} />
            ) : (
              <AlertCircle size={19} />
            )}
            <span>{formMessage.text}</span>
          </div>
        )}

        <form onSubmit={handleSupportSubmit}>
          <div className="help-form-row">
            <div className="help-form-group">
              <label>
                <UserRound size={15} />
                Your Name
              </label>
              <input
                type="text"
                value={profileLoading ? "Loading..." : user.name}
                readOnly
              />
            </div>

            <div className="help-form-group">
              <label>
                <Mail size={15} />
                Email Address
              </label>
              <input
                type="email"
                value={profileLoading ? "Loading..." : user.email}
                readOnly
              />
            </div>
          </div>

          <div className="help-form-group">
            <label htmlFor="support-subject">Subject</label>
            <input
              id="support-subject"
              type="text"
              placeholder="What do you need help with?"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              minLength={3}
              maxLength={120}
              required
            />
          </div>

          <div className="help-form-group">
            <label htmlFor="support-message">Message</label>
            <textarea
              id="support-message"
              rows={5}
              placeholder="Describe your issue or question..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              minLength={10}
              maxLength={2000}
              required
            />
            <span className="help-character-count">
              {message.length}/2000 characters
            </span>
          </div>

          <button
            type="submit"
            className="help-submit-btn"
            disabled={submitting || profileLoading}
          >
            <Send size={17} />
            {submitting ? "Submitting..." : "Submit Request"}
          </button>
        </form>
      </section>
    </div>
  );
};

export default Help;

import { useEffect, useRef } from "react";
import { skillName, type AssessmentRecord } from "../../services/assessment";
import { AssessmentResults } from "./AssessmentResults";

export function AssessmentCompletion({ record, onClose }: {
    record: AssessmentRecord;
    onClose: () => void;
}) {
    const heading = useRef<HTMLHeadingElement>(null);
    const overall = record.results.overall.status === "available"
        ? record.results.overall.category : null;

    useEffect(() => {
        heading.current?.closest('.assessment-content')?.scrollTo({ top: 0 });
        heading.current?.focus({ preventScroll: true });
    }, [record.id]);

    return <section className="assessment-completion profile-proficiency" aria-labelledby="assessment-complete-title">
        <header className="assessment-completion-header">
            <p className="profile-proficiency-eyebrow" role="status">Saved to your profile</p>
            <h3 id="assessment-complete-title" ref={heading} tabIndex={-1}>Your results are ready</h3>
            <p>Here’s a snapshot of your French proficiency.</p>
        </header>

        <div className="profile-proficiency-card">
            <dl className="profile-proficiency-overall">
                <dt>Estimated overall level</dt>
                <dd className={overall ? undefined : "profile-proficiency-unavailable"}>
                    {overall ?? "Not established"}
                </dd>
            </dl>
            <dl className="profile-proficiency-skills">
                {record.scoringPolicy.includedSkills.map(skill => {
                    const result = record.results.skills[skill];
                    const level = result?.placementStatus === "established" ? result.category : null;
                    return <div key={skill}>
                        <dt>{skillName(skill)}</dt>
                        <dd className={level ? undefined : "profile-proficiency-unavailable"}>
                            {level ?? (result ? "Not established" : "Not assessed")}
                        </dd>
                    </div>;
                })}
            </dl>
            {!overall && <p className="assessment-completion-note">There wasn’t enough evidence to establish an overall level. Any individual skill levels shown above are still saved.</p>}
            <p className="profile-proficiency-date">
                Completed <time dateTime={record.completedAt}>{new Date(record.completedAt).toLocaleDateString(undefined,
                    { month: "long", day: "numeric", year: "numeric" })}</time>
            </p>
            <p className="profile-proficiency-caption">These are estimated levels, not a certified CEFR result. Your conversation difficulty hasn’t changed.</p>
        </div>

        <div className="assessment-completion-actions">
            <p>You can revisit these results in your profile.</p>
            <button type="button" className="assessment-completion-done" onClick={onClose}>Done</button>
        </div>

        <details className="profile-proficiency-advanced" key={record.id}>
            <summary>Advanced test details</summary>
            <div className="profile-proficiency-advanced-content">
                <p className="profile-proficiency-advanced-intro">Explore scoring evidence and review your questions and answers.</p>
                <AssessmentResults record={record} />
            </div>
        </details>
    </section>;
}

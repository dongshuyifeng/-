import React, { useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Target, Lightbulb, CheckCircle2, ChevronRight, Info } from 'lucide-react';
import { Scenario } from '../constants';
import { cn } from '../lib/utils';

interface ScenarioStudyViewProps {
  scenario: Scenario;
  onComplete: () => void;
}

export const ScenarioStudyView: React.FC<ScenarioStudyViewProps> = ({ scenario, onComplete }) => {
  const [showSolution, setShowSolution] = useState(false);
  const { caseStudy } = scenario;

  if (!caseStudy) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-4">
        <Info size={48} className="opacity-20" />
        <p>该场景暂无静态学习资料。</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden bg-white rounded-3xl shadow-sm border border-slate-100">
      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-3xl mx-auto space-y-10">
          {/* Background Section */}
          <section>
            <div className="flex items-center gap-2 text-indigo-600 mb-4">
              <BookOpen size={20} />
              <h3 className="font-bold uppercase tracking-wider text-xs">实务背景描述</h3>
            </div>
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 leading-relaxed text-slate-700">
              {caseStudy.background}
            </div>
          </section>

          {/* Challenge Section */}
          <section>
            <div className="flex items-center gap-2 text-rose-600 mb-4">
              <Target size={20} />
              <h3 className="font-bold uppercase tracking-wider text-xs">核心实务挑战</h3>
            </div>
            <div className="bg-rose-50/50 rounded-2xl p-6 border border-rose-100 leading-relaxed text-rose-900 font-medium">
              {caseStudy.challenge}
            </div>
          </section>

          {/* Key Points Section */}
          <section>
            <div className="flex items-center gap-2 text-emerald-600 mb-4">
              <Lightbulb size={20} />
              <h3 className="font-bold uppercase tracking-wider text-xs">关键知识点解析</h3>
            </div>
            <div className="grid gap-3">
              {caseStudy.keyPoints.map((point, i) => (
                <div key={i} className="flex gap-4 items-start bg-emerald-50/30 p-4 rounded-xl border border-emerald-100/50">
                  <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 text-xs font-bold">
                    {i + 1}
                  </div>
                  <p className="text-slate-700 text-sm leading-relaxed">{point}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Solution Section */}
          <section className="pt-6 border-t border-slate-100">
            {!showSolution ? (
              <button
                onClick={() => setShowSolution(true)}
                className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2 shadow-lg shadow-slate-200"
              >
                查看专家实务建议
                <ChevronRight size={18} />
              </button>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center gap-2 text-amber-600 mb-4">
                  <CheckCircle2 size={20} />
                  <h3 className="font-bold uppercase tracking-wider text-xs">专家标准解决方案</h3>
                </div>
                <div className="bg-amber-50 rounded-2xl p-6 border border-amber-100 leading-relaxed text-amber-900 italic">
                  {caseStudy.expertSolution}
                </div>
                
                <div className="flex justify-center pt-8">
                  <button
                    onClick={onComplete}
                    className="bg-indigo-600 text-white px-10 py-4 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200"
                  >
                    完成本次实务学习
                  </button>
                </div>
              </motion.div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

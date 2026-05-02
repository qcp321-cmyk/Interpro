/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GoogleGenAI } from "@google/genai";
import { Mic, Loader2 } from 'lucide-react';
import Markdown from 'react-markdown';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

enum Persona {
  Encourager = 'The Encourager',
  Challenger = 'The Challenger',
  Pragmatist = 'The Pragmatist'
}

export default function App() {
  const [interviewStarted, setInterviewStarted] = useState(false);
  const [jobDescription, setJobDescription] = useState('');
  const [currentOrg, setCurrentOrg] = useState('');
  const [targetJobTitle, setTargetJobTitle] = useState('');
  const [selectedPersona, setSelectedPersona] = useState<Persona>(Persona.Encourager);

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-orange-500/30">
      <nav className="fixed top-0 inset-x-0 z-50 flex justify-center">
        <div className="h-8 bg-zinc-900 rounded-b-3xl w-48 flex items-center justify-center text-xs text-zinc-500 font-mono tracking-widest uppercase">
          InterviewPrep AI _ v2
        </div>
      </nav>

      <main className="pt-24 pb-12 px-6">
        {!interviewStarted ? (
          <LandingPage 
            jobDescription={jobDescription} setJobDescription={setJobDescription}
            currentOrg={currentOrg} setCurrentOrg={setCurrentOrg}
            targetJobTitle={targetJobTitle} setTargetJobTitle={setTargetJobTitle}
            selectedPersona={selectedPersona} setSelectedPersona={setSelectedPersona}
            startInterview={() => setInterviewStarted(true)}
          />
        ) : (
          <InterviewSession 
            jobDescription={jobDescription}
            currentOrg={currentOrg}
            targetJobTitle={targetJobTitle}
            selectedPersona={selectedPersona}
            quitSession={() => setInterviewStarted(false)}
          />
        )}
      </main>
    </div>
  );
}

function LandingPage({ jobDescription, setJobDescription, currentOrg, setCurrentOrg, targetJobTitle, setTargetJobTitle, selectedPersona, setSelectedPersona, startInterview }: any) {
    return (
        <div className="max-w-2xl mx-auto space-y-12">
            <div className="text-center space-y-4">
                <h1 className="text-5xl font-black tracking-tighter text-white">
                    Master Your <span className="text-indigo-500">Interview</span>
                </h1>
                <p className="text-xl text-zinc-400 font-light">
                    Simulate real-world hiring scenarios tailored to your career goals.
                </p>
            </div>

            <Card className="shadow-2xl bg-zinc-900 border-zinc-800 text-white">
                <CardHeader>
                    <CardTitle className="text-2xl font-bold tracking-tight">Setup Simulation</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label className="text-zinc-400">Target Job Title</Label>
                        <Input placeholder="e.g. Software Engineer" value={targetJobTitle} onChange={(e) => setTargetJobTitle(e.target.value)} className="bg-zinc-800 border-zinc-700" />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-zinc-400">Current Organization</Label>
                        <Input placeholder="e.g. Google..." value={currentOrg} onChange={(e) => setCurrentOrg(e.target.value)} className="bg-zinc-800 border-zinc-700" />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-zinc-400">Interviewer Persona</Label>
                        <Select value={selectedPersona} onValueChange={setSelectedPersona}>
                            <SelectTrigger className="bg-zinc-800 border-zinc-700"><SelectValue/></SelectTrigger>
                            <SelectContent className="bg-zinc-800 border-zinc-700">
                                {Object.values(Persona).map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label className="text-zinc-400">Job Description</Label>
                        <Textarea placeholder="Paste target job description and responsibilities here..." value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} className="min-h-[150px] bg-zinc-800 border-zinc-700" />
                    </div>
                    <Button onClick={startInterview} className="w-full h-12 text-lg font-bold bg-indigo-600 hover:bg-indigo-700">Start Mock Interview</Button>
                </CardContent>
            </Card>
        </div>
    )
}

function InterviewSession({ jobDescription, currentOrg, targetJobTitle, selectedPersona, quitSession }: any) {
  const [currentQuestion, setCurrentQuestion] = useState('Generating initial question...');
  const [userAnswer, setUserAnswer] = useState('');
  const [feedback, setFeedback] = useState('');
  const [bestAnswer, setBestAnswer] = useState('');
  const [loading, setLoading] = useState(true);

  const generateQuestion = async () => {
    setLoading(true);
    setFeedback('');
    setBestAnswer('');
    setUserAnswer('');
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `You are an interviewer with the persona: ${selectedPersona}. 
                   The candidate is applying for the position of "${targetJobTitle}".
                   The candidate currently works at "${currentOrg}".
                   The target job's roles and responsibilities are:
                   "${jobDescription}"
                   
                   Generate a single, high-quality interview question tailored for this specific role and organization.
                   Ensure the question falls into one of these categories:
                   1. Technical skills (related to the JD)
                   2. Behavioral aspects
                   3. Industry knowledge
                   
                   Make the question engaging and relevant to the provided job description and persona style.`,
      });
      setCurrentQuestion(response.text || 'Could not generate question.');
    } catch (e) {
      setCurrentQuestion('Error generating question.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generateQuestion();
  }, []);

  const submitAnswer = async () => {
    setLoading(true);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Evaluate this answer: "${userAnswer}" for the question: "${currentQuestion}" 
                   based on the job description: "${jobDescription}". 
                   Persona: ${selectedPersona}.
                   Role: ${targetJobTitle} at ${currentOrg}.
                   
                   Return in JSON format: { "feedback": "...", "bestAnswer": "..." }`,
        config: { responseMimeType: "application/json" }
      });
      const result = JSON.parse(response.text || '{}');
      setFeedback(result.feedback || 'No feedback provided.');
      setBestAnswer(result.bestAnswer || 'No best answer provided.');
    } catch (e) { setFeedback('Error'); }
    finally { setLoading(false); }
  };

  return (
    <Card className="shadow-xl bg-zinc-900 border-zinc-800 text-white overflow-hidden max-w-2xl mx-auto">
      <CardHeader className="bg-indigo-900/50">
        <CardTitle className="text-xl flex items-center justify-between">
          <span>{targetJobTitle} Mock Interview ({selectedPersona})</span>
          <Button variant="ghost" onClick={quitSession}>Quit</Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-8 space-y-6">
        {!feedback ? (
            <>
                <div className="p-6 bg-zinc-800 rounded-xl">
                    <p className="text-xl">{currentQuestion}</p>
                </div>
                <Textarea value={userAnswer} onChange={e => setUserAnswer(e.target.value)} placeholder="Your answer..." className="bg-zinc-800 border-zinc-700 min-h-[100px]" />
                <Button onClick={submitAnswer} disabled={loading} className="w-full">{loading ? 'Evaluating...' : 'Submit'}</Button>
            </>
        ) : (
            <div className="space-y-4">
                <div className="p-4 bg-indigo-900/30 rounded-xl"><Markdown>{feedback}</Markdown></div>
                <div className="p-4 bg-green-900/30 rounded-xl"><Markdown>{bestAnswer}</Markdown></div>
                <Button onClick={generateQuestion} className="w-full">Next Question</Button>
            </div>
        )}
      </CardContent>
    </Card>
  )
}

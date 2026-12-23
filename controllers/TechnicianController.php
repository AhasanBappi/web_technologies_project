<?php

class TechnicianController
{
    private function getRepair()
    {
        $repair = findRepair(inputId("id", "J"));
        if ($repair === null) {
            sendError("This repair was not found.");
        }
        return $repair;
    }

    public function acceptRequest()
    {
        $technician = requireRole("technician");
        $repair = $this->getRepair();
        $slot = findSlot(inputId("slotId", "S"));
        if ($repair["status"] !== "Requested") {
            sendError("This request was already answered.");
        }
        if ($slot === null || $slot["date"] < todayDate()) {
            sendError("Please select a free slot.");
        }

        $time = $slot["date"] . " " . $slot["time"];
        db()->begin_transaction();
        if (!bookSlot($slot["id"], $repair["id"])) {
            db()->rollback();
            sendError("This slot is already booked. Please select another one.");
        }
        updateRepairStatus($repair["id"], "Scheduled");
        addRepairNote($repair["id"], "Scheduled", "Appointment scheduled for " . $time . ". Please bring your vehicle on time.");
        addLog($technician, "Repair J" . $repair["id"] . " accepted and scheduled for " . $time);
        db()->commit();
        sendSuccess("Repair J" . $repair["id"] . " scheduled for " . $time . ".");
    }

    public function rejectRequest()
    {
        $technician = requireRole("technician");
        $reason = inputText("reason", 500);
        $repair = $this->getRepair();
        if ($repair["status"] !== "Requested") {
            sendError("This request was already answered.");
        }

        db()->begin_transaction();
        updateRepairStatus($repair["id"], "Rejected");
        addRepairNote($repair["id"], "Rejected", $reason !== "" ? $reason : "Request rejected by technician.");
        addLog($technician, "Repair J" . $repair["id"] . " rejected");
        db()->commit();
        sendSuccess("Repair J" . $repair["id"] . " rejected.");
    }

    public function addSlot()
    {
        $technician = requireRole("technician");
        $date = inputText("date");
        $time = inputText("time");
        $times = ["09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM"];

        if (!isValidDate($date) || $date < todayDate()) {
            sendError("Please choose today or a future date.");
        }
        if (!in_array($time, $times, true)) {
            sendError("Please select a time.");
        }
        if (slotExists($date, $time)) {
            sendError("This slot already exists.");
        }

        addSlot($date, $time);
        addLog($technician, "Added appointment slot " . $date . " " . $time);
        sendSuccess("Slot added: " . $date . " " . $time);
    }

    public function deleteSlot()
    {
        $technician = requireRole("technician");
        $slot = findSlot(inputId("id", "S"));
        if ($slot === null || $slot["booked"]) {
            sendError("This slot cannot be deleted.");
        }

        deleteSlot($slot["id"]);
        addLog($technician, "Deleted appointment slot S" . $slot["id"]);
        sendSuccess("Slot S" . $slot["id"] . " deleted.");
    }

    public function saveEstimate()
    {
        $technician = requireRole("technician");
        $diagnosis = inputText("diagnosis", 1000);
        $labor = inputNumber("labor");
        $repair = $this->getRepair();

        if (in_array($repair["status"], ["Completed", "Rejected", "Requested"], true)) {
            sendError("This job is closed. The estimate cannot be changed.");
        }
        if (mb_strlen($diagnosis) < 5) {
            sendError("Please write the diagnosis.");
        }
        if ($labor === null) {
            sendError("Please enter a valid labor charge.");
        }

        $parts = $this->readParts();
        $estimate = $labor + array_sum(array_column($parts, "cost"));

        db()->begin_transaction();
        saveRepairEstimate($repair["id"], $diagnosis, $parts, $labor, $estimate);
        addRepairNote($repair["id"], $repair["status"], "Diagnosis: " . $diagnosis . " | Estimate: " . money($estimate));
        addLog($technician, "Prepared estimate for repair J" . $repair["id"] . " (" . money($estimate) . ")");
        db()->commit();
        sendSuccess("Diagnosis and estimate saved. The customer can now see it.");
    }

    private function readParts()
    {
        $list = inputData()["parts"] ?? [];
        if (!is_array($list) || count($list) > 50) {
            sendError("The parts list is not valid.");
        }
        $parts = [];
        foreach ($list as $part) {
            $name = is_array($part) && is_string($part["name"] ?? null) ? trim($part["name"]) : "";
            $cost = is_array($part) ? wholeNumber($part["cost"] ?? null) : null;
            if ($name === "" || mb_strlen($name) > 100 || $cost === null) {
                sendError("Please enter part name and a valid cost.");
            }
            $parts[] = ["name" => $name, "cost" => $cost];
        }
        return $parts;
    }

    public function updateProgress()
    {
        $technician = requireRole("technician");
        $newStatus = inputText("newStatus");
        $note = inputText("note", 1000);
        $recommendation = inputText("recommendation", 1000);
        $repair = $this->getRepair();

        if ($repair["status"] === "Requested") {
            sendError("This job is not scheduled yet.");
        }

        if ($newStatus === "note") {
            if ($note === "") {
                sendError("Please write a note.");
            }
            addRepairNote($repair["id"], $repair["status"], $note);
            addLog($technician, "Added note to repair J" . $repair["id"]);
            sendSuccess("Progress updated.");
        }

        $nextStatus = ["Scheduled" => "Received", "Received" => "In Progress", "In Progress" => "Completed"];
        if (($nextStatus[$repair["status"]] ?? "") !== $newStatus) {
            sendError("The status cannot be changed to this step.");
        }
        if ($newStatus === "Completed" && $repair["estimate"] <= 0) {
            sendError("Please save the diagnosis and estimate before completing the job.");
        }

        db()->begin_transaction();
        updateRepairStatus($repair["id"], $newStatus);
        addRepairNote($repair["id"], $newStatus, $note !== "" ? $note : "Status changed to " . $newStatus . ".");
        addLog($technician, "Changed repair J" . $repair["id"] . " status to " . $newStatus);
        if ($newStatus === "Completed") {
            addHistory(
                $repair["id"], $repair["regNo"], $repair["brand"], $repair["model"], todayDate(),
                $repair["serviceType"] . " - " . $repair["diagnosis"],
                implode(", ", array_column($repair["parts"], "name")),
                $repair["estimate"], $recommendation
            );
        }
        db()->commit();
        sendSuccess("Progress updated.");
    }

    public function addHistory()
    {
        $technician = requireRole("technician");
        $regNo = mb_strtoupper(inputText("regNo", 50));
        $brand = inputText("brand", 50);
        $model = inputText("model", 50);
        $date = inputText("date");
        $work = inputText("work", 1000);
        $parts = inputText("parts", 500);
        $cost = inputNumber("cost");
        $recommendation = inputText("recommendation", 1000);

        if (mb_strlen($regNo) < 5 || $brand === "" || $model === "" || $work === "") {
            sendError("Please fill registration no., brand, model and work done.");
        }
        if (!isValidDate($date) || $date > todayDate()) {
            sendError("Service date cannot be in the future.");
        }
        if ($cost === null) {
            sendError("Please enter a valid cost.");
        }

        $id = addHistory(null, $regNo, $brand, $model, $date, $work, $parts, $cost, $recommendation);
        addLog($technician, "Added service history record H" . $id . " for " . $regNo);
        sendSuccess("Service record added.");
    }

    public function deleteHistory()
    {
        $technician = requireRole("technician");
        $id = inputId("id", "H");
        deleteHistory($id);
        addLog($technician, "Deleted service history record H" . $id);
        sendSuccess("Service record deleted.");
    }
}

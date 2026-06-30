import EmployeeCreateForm from "@/components/hris/EmployeeCreateForm.tsx"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button.tsx"
import { ArrowLeft } from "lucide-react"

const EmployeeCreate = () => {

  return (
    <div>
      <div className="px-2 py-5">
        <Link to="/hr/employees">
          <Button className="cursor-pointer">
            <ArrowLeft />
          </Button>
        </Link>
      </div>
      <EmployeeCreateForm />
    </div>
  )
}

export default EmployeeCreate;